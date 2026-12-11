import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getBillingCycleInfo } from '@/lib/billing';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
    const currentMonth = getBillingCycleInfo().month;

    const room = await prisma.room.findUnique({
      where: { id },
      include: {
        beds: {
          include: {
            student: {
              include: {
                payments: {
                  where: { month: currentMonth },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const occupiedCount = room.beds.filter((b) => b.isOccupied).length;
    const availableCount = room.beds.length - occupiedCount;

    return NextResponse.json({
      success: true,
      room: {
        ...room,
        occupiedCount,
        availableCount,
      },
    });
  } catch (error) {
    console.error('Error fetching room details:', error);
    return NextResponse.json({ error: 'Failed to fetch room' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
    const existing = await prisma.room.findUnique({
      where: { id },
      include: { beds: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const body = await request.json();
    const { floor, roomType, amenities, notes, totalBeds } = body;

    let nextTotalBeds = existing.totalBeds;
    if (totalBeds !== undefined && totalBeds !== null && totalBeds !== '') {
      const parsed = parseInt(String(totalBeds), 10);
      if (isNaN(parsed) || parsed < 1 || parsed > 50) {
        return NextResponse.json({ error: 'Room capacity must be between 1 and 50 beds.' }, { status: 400 });
      }
      nextTotalBeds = parsed;
    }

    const occupiedBeds = existing.beds.filter((b) => b.isOccupied);
    if (nextTotalBeds < occupiedBeds.length) {
      return NextResponse.json(
        {
          error: `Cannot reduce capacity to ${nextTotalBeds} beds because ${occupiedBeds.length} beds are currently occupied.`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (nextTotalBeds > existing.beds.length) {
        const existingNumbers = new Set(existing.beds.map((b) => b.bedNumber));
        let idx = 1;
        let toAdd = nextTotalBeds - existing.beds.length;
        while (toAdd > 0) {
          const candidate = `Bed ${idx}`;
          if (!existingNumbers.has(candidate)) {
            await tx.bed.create({
              data: {
                bedNumber: candidate,
                roomId: id,
                isOccupied: false,
              },
            });
            existingNumbers.add(candidate);
            toAdd--;
          }
          idx++;
        }
      } else if (nextTotalBeds < existing.beds.length) {
        const toRemoveCount = existing.beds.length - nextTotalBeds;
        const unoccupied = existing.beds
          .filter((b) => !b.isOccupied)
          .sort((a, b) => {
            const numA = parseInt((a.bedNumber.match(/\d+/) || ['0'])[0], 10);
            const numB = parseInt((b.bedNumber.match(/\d+/) || ['0'])[0], 10);
            return numB - numA;
          })
          .slice(0, toRemoveCount);

        if (unoccupied.length < toRemoveCount) {
          throw new Error('INSUFFICIENT_VACANT_BEDS');
        }

        await tx.bed.deleteMany({
          where: { id: { in: unoccupied.map((b) => b.id) } },
        });
      }

      return tx.room.update({
        where: { id },
        data: {
          floor: floor !== undefined ? parseInt(floor, 10) : undefined,
          roomType: roomType || undefined,
          totalBeds: nextTotalBeds,
          amenities: amenities !== undefined ? amenities : undefined,
          notes: notes !== undefined ? notes : undefined,
        },
        include: { beds: true },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'ROOM_UPDATED',
      entityType: 'Room',
      entityId: id,
      details: `Updated Room ${existing.roomNumber} (capacity: ${updated.totalBeds} beds)`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, room: updated });
  } catch (error: any) {
    if (error?.message === 'INSUFFICIENT_VACANT_BEDS') {
      return NextResponse.json(
        { error: 'Cannot reduce room capacity below currently occupied beds.' },
        { status: 400 }
      );
    }
    console.error('Error updating room:', error);
    return NextResponse.json({ error: 'Failed to update room' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;

    const existing = await prisma.room.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const occupiedBeds = await prisma.bed.findFirst({
      where: {
        roomId: id,
        isOccupied: true,
      },
    });

    if (occupiedBeds) {
      return NextResponse.json(
        { error: 'Cannot delete room because it currently has active residents. Please reassign or check out the students first.' },
        { status: 400 }
      );
    }

    await prisma.room.delete({
      where: { id },
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'ROOM_DELETED',
      entityType: 'Room',
      entityId: id,
      details: `Deleted Room ${existing.roomNumber}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, message: 'Room deleted successfully' });
  } catch (error) {
    console.error('Error deleting room:', error);
    return NextResponse.json({ error: 'Failed to delete room' }, { status: 500 });
  }
}
