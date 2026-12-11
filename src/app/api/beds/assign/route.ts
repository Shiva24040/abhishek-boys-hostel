import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getBillingCycleInfo } from '@/lib/billing';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export async function POST(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { studentId, bedId } = await request.json();

    if (!studentId || !bedId) {
      return NextResponse.json({ error: 'Student ID and Bed ID are required' }, { status: 400 });
    }

    const setting = await prisma.hostelSetting.findFirst();
    const cycle = getBillingCycleInfo(new Date(), setting?.feeDueDay ?? 5);

    const outcome = await prisma.$transaction(async (tx) => {
      const bed = await tx.bed.findUnique({
        where: { id: bedId },
        include: { room: true },
      });

      if (!bed) {
        return { error: 'Bed not found', status: 404 as const };
      }

      if (bed.isOccupied) {
        return { error: 'This bed is already occupied by another student.', status: 400 as const };
      }

      const claimed = await tx.bed.updateMany({
        where: { id: bedId, isOccupied: false },
        data: { isOccupied: true },
      });
      if (claimed.count === 0) {
        return { error: 'This bed was just assigned in another request.', status: 409 as const };
      }

      const student = await tx.student.findUnique({
        where: { id: studentId },
      });

      if (!student) {
        throw new Error('STUDENT_NOT_FOUND');
      }

      if (student.bedId && student.bedId !== bedId) {
        await tx.bed.update({
          where: { id: student.bedId },
          data: { isOccupied: false },
        });
      }

      await tx.bedAssignment.updateMany({
        where: { studentId, isActive: true },
        data: { isActive: false, releasedAt: new Date() },
      });

      await tx.bedAssignment.create({
        data: {
          studentId,
          roomId: bed.roomId,
          bedId,
          isActive: true,
          assignedBy: currentAdmin.name || 'Admin',
          notes: `Assigned ${bed.bedNumber} in Room ${bed.room.roomNumber}`,
        },
      });

      await tx.student.update({
        where: { id: studentId },
        data: {
          bedId: bedId,
          roomId: bed.roomId,
          status: 'ACTIVE',
        },
      });

      const existingPayment = await tx.payment.findFirst({
        where: { studentId, month: cycle.month },
      });
      if (!existingPayment) {
        const feeAmount = student.monthlyFee || setting?.defaultMonthlyFee || 5000;
        const createdPay = await tx.payment.create({
          data: {
            studentId,
            month: cycle.month,
            monthIndex: cycle.monthIndex,
            year: cycle.year,
            amount: feeAmount,
            amountPaid: 0,
            dueDate: cycle.dueDate,
            status: 'PENDING',
            remarks: `Hostel fee generated upon bed allocation (${cycle.month})`,
          },
        });
        await tx.feeRecord.upsert({
          where: { studentId_month: { studentId, month: cycle.month } },
          update: { paymentId: createdPay.id },
          create: {
            studentId,
            paymentId: createdPay.id,
            month: cycle.month,
            monthIndex: cycle.monthIndex,
            year: cycle.year,
            amountDue: feeAmount,
            amountPaid: 0,
            dueDate: cycle.dueDate,
            status: 'PENDING',
          },
        });
      }

      await tx.notification.create({
        data: {
          title: 'Bed Assigned',
          message: `${student.fullName} was allocated ${bed.bedNumber} in Room ${bed.room.roomNumber}.`,
          type: 'BED_VACANCY',
          link: '/rooms',
        },
      });

      return { bed, student };
    });

    if ('error' in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'BED_ASSIGNED',
      entityType: 'BedAssignment',
      entityId: bedId,
      details: `Assigned ${outcome.bed.bedNumber} in Room ${outcome.bed.room.roomNumber} to ${outcome.student.fullName}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: `${outcome.bed.bedNumber} in Room ${outcome.bed.room.roomNumber} successfully assigned to ${outcome.student.fullName}.`,
    });
  } catch (error: any) {
    if (error?.message === 'STUDENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }
    console.error('Error assigning bed:', error);
    return NextResponse.json({ error: 'Failed to assign bed' }, { status: 500 });
  }
}
