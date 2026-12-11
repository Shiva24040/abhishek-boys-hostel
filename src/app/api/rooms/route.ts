import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getBillingCycleInfo } from '@/lib/billing';

export const dynamic = 'force-dynamic';

function extractBedIndex(bedNumber: string): number {
  const m = bedNumber.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

export async function GET(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const floor = searchParams.get('floor');
    const search = searchParams.get('search');

    const where: any = {};
    if (floor && floor !== 'ALL') {
      const parsedFloor = parseInt(floor, 10);
      if (!isNaN(parsedFloor)) {
        where.floor = parsedFloor;
      }
    }
    if (search) {
      where.roomNumber = { contains: search.trim() };
    }

    const currentCycle = getBillingCycleInfo();
    const setting = await prisma.hostelSetting.findFirst();

    const rooms = await prisma.room.findMany({
      where,
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      include: {
        beds: {
          include: {
            student: {
              include: {
                payments: {
                  orderBy: [{ year: 'desc' }, { monthIndex: 'desc' }],
                  take: 3,
                },
              },
            },
          },
        },
      },
    });

    const formattedRooms = rooms.map((room) => {
      const sortedBeds = [...room.beds].sort(
        (a, b) => extractBedIndex(a.bedNumber) - extractBedIndex(b.bedNumber)
      );
      const occupiedCount = sortedBeds.filter((b) => b.isOccupied).length;
      const availableCount = sortedBeds.length - occupiedCount;

      const bedsWithDetails = sortedBeds.map((bed) => {
        const currentPay =
          bed.student?.payments?.find((p) => p.month === currentCycle.month) ||
          bed.student?.payments?.[0];

        return {
          id: bed.id,
          bedNumber: bed.bedNumber,
          roomId: bed.roomId,
          isOccupied: bed.isOccupied,
          student: bed.student
            ? {
                id: bed.student.id,
                studentId: bed.student.studentId,
                fullName: bed.student.fullName,
                phone: bed.student.phone,
                joiningDate: bed.student.joiningDate.toISOString(),
                monthlyFee: bed.student.monthlyFee,
                status: bed.student.status,
                latestPaymentStatus: currentPay?.status || 'PENDING',
              }
            : null,
        };
      });

      return {
        id: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        totalBeds: room.totalBeds,
        roomType: room.roomType,
        amenities: room.amenities,
        notes: room.notes,
        occupiedCount,
        availableCount,
        beds: bedsWithDetails,
      };
    });

    return NextResponse.json({
      success: true,
      rooms: formattedRooms,
      defaultMonthlyFee: setting?.defaultMonthlyFee || 5000,
    });
  } catch (error) {
    console.error('Error fetching rooms:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch rooms' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { roomNumber, floor, totalBeds, roomType, amenities, notes } = body;

    const bedCount = parseInt(totalBeds, 10);
    const parsedFloor = parseInt(floor, 10) || 1;

    if (!roomNumber || isNaN(bedCount) || bedCount < 1 || bedCount > 50) {
      return NextResponse.json(
        { error: 'Room number and total beds (1–50) are required' },
        { status: 400 }
      );
    }

    const existing = await prisma.room.findUnique({
      where: { roomNumber: String(roomNumber).trim() },
    });

    if (existing) {
      return NextResponse.json({ error: `Room ${roomNumber} already exists` }, { status: 400 });
    }

    const newRoom = await prisma.$transaction(async (tx) => {
      const room = await tx.room.create({
        data: {
          roomNumber: String(roomNumber).trim(),
          floor: parsedFloor,
          totalBeds: bedCount,
          roomType: roomType || 'Standard Non-AC',
          amenities: amenities || 'Ceiling Fan, Study Table, Wardrobe, Attached Bathroom, High-speed Wi-Fi',
          notes: notes || null,
        },
      });

      for (let i = 1; i <= bedCount; i++) {
        await tx.bed.create({
          data: {
            bedNumber: `Bed ${i}`,
            roomId: room.id,
            isOccupied: false,
          },
        });
      }
      return room;
    });

    await prisma.notification.create({
      data: {
        title: 'New Room Created',
        message: `Room ${newRoom.roomNumber} with ${bedCount} beds added on Floor ${parsedFloor}.`,
        type: 'BED_VACANCY',
        link: '/rooms',
      },
    });

    return NextResponse.json({ success: true, room: newRoom });
  } catch (error) {
    console.error('Error creating room:', error);
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
  }
}
