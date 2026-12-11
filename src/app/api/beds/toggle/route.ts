import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { bedId, isOccupied } = body;

    if (!bedId) {
      return NextResponse.json({ success: false, error: 'Bed ID is required' }, { status: 400 });
    }

    const bed = await prisma.bed.findUnique({
      where: { id: bedId },
      include: { room: true, student: true },
    });

    if (!bed) {
      return NextResponse.json({ success: false, error: 'Bed not found' }, { status: 404 });
    }

    const nextOccupied = typeof isOccupied === 'boolean' ? isOccupied : !bed.isOccupied;

    if (!nextOccupied && bed.student) {
      await prisma.$transaction(async (tx) => {
        await tx.bed.update({
          where: { id: bedId },
          data: { isOccupied: false },
        });
        await tx.bedAssignment.updateMany({
          where: { studentId: bed.student!.id, isActive: true },
          data: { isActive: false, releasedAt: new Date() },
        });
        await tx.student.update({
          where: { id: bed.student!.id },
          data: { bedId: null, roomId: null },
        });
      });
    } else {
      await prisma.bed.update({
        where: { id: bedId },
        data: { isOccupied: nextOccupied },
      });
    }

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'BED_AVAILABILITY_TOGGLED',
      entityType: 'Bed',
      entityId: bedId,
      details: `Marked ${bed.bedNumber} in Room ${bed.room.roomNumber} as ${
        nextOccupied ? 'Occupied/Full' : 'Available'
      }`,
      ipAddress: getClientIp(request),
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      isOccupied: nextOccupied,
      message: `${bed.bedNumber} (Room ${bed.room.roomNumber}) marked as ${
        nextOccupied ? 'Occupied / Full' : 'Available'
      }.`,
    });
  } catch (error) {
    console.error('Error toggling bed availability:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update bed availability' },
      { status: 500 }
    );
  }
}
