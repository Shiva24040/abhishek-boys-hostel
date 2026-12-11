import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export async function POST(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { bedId } = await request.json();

    if (!bedId) {
      return NextResponse.json({ error: 'Bed ID is required' }, { status: 400 });
    }

    const bed = await prisma.bed.findUnique({
      where: { id: bedId },
      include: { student: true, room: true },
    });

    if (!bed) {
      return NextResponse.json({ error: 'Bed not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.bed.update({
        where: { id: bedId },
        data: { isOccupied: false },
      });

      if (bed.student) {
        await tx.bedAssignment.updateMany({
          where: { studentId: bed.student.id, isActive: true },
          data: { isActive: false, releasedAt: new Date() },
        });
        await tx.student.update({
          where: { id: bed.student.id },
          data: {
            bedId: null,
            roomId: null,
            status: 'LEFT',
            leavingDate: new Date(),
          },
        });
      }

      await tx.notification.create({
        data: {
          title: 'Bed Vacated',
          message: `${bed.bedNumber} in Room ${bed.room.roomNumber} has been vacated and is now available.`,
          type: 'BED_VACANCY',
          link: '/rooms',
        },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'BED_RELEASED',
      entityType: 'Bed',
      entityId: bedId,
      details: `Vacated ${bed.bedNumber} in Room ${bed.room.roomNumber}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: `${bed.bedNumber} in Room ${bed.room.roomNumber} has been vacated and is now available.`,
    });
  } catch (error) {
    console.error('Error releasing bed:', error);
    return NextResponse.json({ error: 'Failed to release bed' }, { status: 500 });
  }
}
