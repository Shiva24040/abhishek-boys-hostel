import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
    const body = await request.json().catch(() => ({}));
    const { checkoutDate, remarks } = body;

    const student = await prisma.student.findUnique({
      where: { id },
      include: { bed: true, room: true },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    if (student.status === 'LEFT') {
      return NextResponse.json({ error: 'Student is already checked out.' }, { status: 400 });
    }

    const leavingDate = checkoutDate ? new Date(checkoutDate) : new Date();

    await prisma.$transaction(async (tx) => {
      if (student.bedId) {
        await tx.bed.update({
          where: { id: student.bedId },
          data: { isOccupied: false },
        });
      }

      await tx.bedAssignment.updateMany({
        where: { studentId: id, isActive: true },
        data: { isActive: false, releasedAt: leavingDate },
      });

      const histRemark = `Checked out on ${leavingDate.toLocaleDateString()}. Previous Room: ${student.room?.roomNumber || 'N/A'}, Bed: ${student.bed?.bedNumber || 'N/A'}. ${remarks || ''}`.trim();

      await tx.student.update({
        where: { id },
        data: {
          status: 'LEFT',
          leavingDate: leavingDate,
          bedId: null,
          roomId: null,
          remarks: student.remarks ? `${student.remarks} | ${histRemark}` : histRemark,
        },
      });

      const bedInfo =
        student.bed && student.room
          ? `${student.bed.bedNumber} in Room ${student.room.roomNumber} is now available.`
          : 'Check-out completed.';

      await tx.notification.create({
        data: {
          title: 'Student Checked Out',
          message: `${student.fullName} has checked out. ${bedInfo}`,
          type: 'BED_VACANCY',
          link: '/rooms',
        },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'STUDENT_CHECKOUT',
      entityType: 'Student',
      entityId: id,
      details: `Checked out ${student.fullName} (${student.studentId})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: `${student.fullName} has been successfully checked out. Bed is now available for new admissions.`,
    });
  } catch (error) {
    console.error('Error checking out student:', error);
    return NextResponse.json({ error: 'Failed to process checkout' }, { status: 500 });
  }
}
