import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';
import {
  ensureMonthlyBillingRecords,
  getBillingCycleInfo,
  getSelectableMonths,
  parseBillingMonth,
  syncOverdueFeeStatuses,
} from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const currentCycle = getBillingCycleInfo();
    const month = searchParams.get('month') || currentCycle.month;
    const status = searchParams.get('status');
    const studentId = searchParams.get('studentId');
    const search = searchParams.get('search');

    if (month === currentCycle.month) {
      await ensureMonthlyBillingRecords(currentCycle.month);
    } else {
      await syncOverdueFeeStatuses().catch(() => {});
    }

    const where: any = {};
    if (month && month !== 'ALL') {
      where.month = month;
    }
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (studentId) {
      where.studentId = studentId;
    }
    if (search) {
      where.student = {
        OR: [
          { fullName: { contains: search } },
          { studentId: { contains: search } },
          { phone: { contains: search } },
        ],
      };
    }

    const [payments, distinctMonths, setting] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          student: {
            include: {
              room: true,
              bed: true,
            },
          },
          receipt: true,
        },
      }),
      prisma.payment.findMany({
        distinct: ['month'],
        select: { month: true },
      }),
      prisma.hostelSetting.findFirst(),
    ]);

    const availableMonths = getSelectableMonths(distinctMonths.map((d) => d.month));

    const formatted = payments.map((p) => ({
      id: p.id,
      studentId: p.studentId,
      studentName: p.student.fullName,
      studentCode: p.student.studentId,
      roomNumber: p.student.room?.roomNumber || '—',
      bedNumber: p.student.bed?.bedNumber || '—',
      month: p.month,
      monthIndex: p.monthIndex,
      year: p.year,
      amount: p.amount,
      amountPaid: p.amountPaid,
      dueDate: p.dueDate.toISOString(),
      paymentDate: p.paymentDate ? p.paymentDate.toISOString() : null,
      status: p.status,
      paymentMethod: p.paymentMethod,
      transactionId: p.transactionId,
      remarks: p.remarks,
      receipt: p.receipt
        ? {
            id: p.receipt.id,
            fileUrl: p.receipt.fileUrl,
            fileName: p.receipt.fileName,
            status: p.receipt.status,
            paymentDate: p.receipt.paymentDate.toISOString(),
          }
        : null,
    }));

    return NextResponse.json({
      success: true,
      payments: formatted,
      currentMonth: currentCycle.month,
      availableMonths,
      defaultMonthlyFee: setting?.defaultMonthlyFee || 5000,
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json({ error: 'Failed to fetch payments' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const {
      paymentId,
      studentId,
      month,
      amountPaid,
      paymentMethod,
      transactionId,
      paymentDate,
      remarks,
      receiptUrl,
    } = body;

    const parsedAmount = parseFloat(amountPaid);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Valid payment amount is required' }, { status: 400 });
    }

    const setting = await prisma.hostelSetting.findFirst();
    const dueDay = setting?.feeDueDay ?? 5;
    const defaultFee = setting?.defaultMonthlyFee ?? 5000;

    let targetPayment = null;

    if (paymentId) {
      targetPayment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: { student: { include: { room: true } } },
      });
    } else if (studentId && month) {
      targetPayment = await prisma.payment.findFirst({
        where: { studentId, month },
        include: { student: { include: { room: true } } },
      });

      if (!targetPayment) {
        const student = await prisma.student.findUnique({
          where: { id: studentId },
          include: { room: true },
        });
        if (!student) {
          return NextResponse.json({ error: 'Student not found' }, { status: 404 });
        }
        const cycle = parseBillingMonth(month, dueDay);
        targetPayment = await prisma.payment.create({
          data: {
            studentId,
            month: cycle.month,
            monthIndex: cycle.monthIndex,
            year: cycle.year,
            amount: student.monthlyFee || defaultFee,
            amountPaid: 0,
            dueDate: cycle.dueDate,
            status: 'PENDING',
            remarks: `Monthly fee for ${cycle.month}`,
          },
          include: { student: { include: { room: true } } },
        });
      }
    }

    if (!targetPayment) {
      return NextResponse.json({ error: 'Payment record not found' }, { status: 404 });
    }

    const newAmountPaid = (targetPayment.amountPaid || 0) + parsedAmount;
    const newStatus = newAmountPaid < targetPayment.amount ? 'PARTIALLY_PAID' : 'PAID';
    const payDate = paymentDate ? new Date(paymentDate) : new Date();
    const txCode = transactionId?.trim() || `TXN${Date.now().toString().slice(-8)}`;

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.update({
        where: { id: targetPayment!.id },
        data: {
          amountPaid: newAmountPaid,
          paymentDate: payDate,
          paymentMethod: paymentMethod || 'UPI',
          transactionId: txCode,
          status: newStatus,
          remarks: remarks || `Payment received on ${payDate.toLocaleDateString()}`,
        },
        include: { student: true },
      });

      if (receiptUrl) {
        const existingReceipt = await tx.receipt.findUnique({ where: { paymentId: p.id } });
        if (existingReceipt) {
          await tx.receipt.update({
            where: { id: existingReceipt.id },
            data: {
              amount: newAmountPaid,
              paymentDate: payDate,
              paymentMethod: paymentMethod || 'UPI',
              transactionId: txCode,
              fileUrl: receiptUrl,
              status: 'APPROVED',
              adminNotes: 'Auto-verified with recorded payment',
            },
          });
        } else {
          await tx.receipt.create({
            data: {
              paymentId: p.id,
              studentId: p.studentId,
              month: p.month,
              amount: parsedAmount,
              paymentDate: payDate,
              paymentMethod: paymentMethod || 'UPI',
              transactionId: txCode,
              fileUrl: receiptUrl,
              fileName: `Receipt_${p.month.replace(/\s+/g, '_')}_${p.student.studentId}.png`,
              fileType: 'image/jpeg',
              fileSize: 104857,
              status: 'APPROVED',
              adminNotes: 'Auto-verified with recorded payment',
            },
          });
        }
      }

      await tx.feeRecord.upsert({
        where: { studentId_month: { studentId: p.studentId, month: p.month } },
        update: {
          paymentId: p.id,
          amountDue: p.amount,
          amountPaid: newAmountPaid,
          status: newStatus,
        },
        create: {
          studentId: p.studentId,
          paymentId: p.id,
          month: p.month,
          monthIndex: p.monthIndex,
          year: p.year,
          amountDue: p.amount,
          amountPaid: newAmountPaid,
          dueDate: p.dueDate,
          status: newStatus,
        },
      });

      await tx.notification.create({
        data: {
          title: 'Payment Received',
          message: `₹${parsedAmount.toLocaleString('en-IN')} received from ${p.student.fullName} for ${p.month}.`,
          type: 'PAYMENT_RECEIVED',
          link: '/fees',
        },
      });

      return p;
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'PAYMENT_RECORDED',
      entityType: 'Payment',
      entityId: updated.id,
      details: `Recorded ₹${parsedAmount} (${paymentMethod || 'UPI'}, ref ${txCode}) for ${updated.student.fullName} - ${updated.month}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: `Payment of ₹${parsedAmount.toLocaleString('en-IN')} successfully recorded.`,
      payment: updated,
    });
  } catch (error) {
    console.error('Error recording payment:', error);
    return NextResponse.json({ error: 'Failed to record payment' }, { status: 500 });
  }
}
