import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isAdminRole, requireAdmin, requireAuth } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const requestedStudentId = searchParams.get('studentId');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (!isAdminRole(user.role)) {
      if (!user.studentId) {
        return NextResponse.json({ success: true, receipts: [] });
      }
      where.studentId = user.studentId;
    } else if (requestedStudentId) {
      where.studentId = requestedStudentId;
    }

    const receipts = await prisma.receipt.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          include: { room: true, bed: true },
        },
        payment: true,
      },
    });

    const formatted = receipts.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      studentName: r.student.fullName,
      studentCode: r.student.studentId,
      roomNumber: r.student.room?.roomNumber || '—',
      bedNumber: r.student.bed?.bedNumber || '—',
      month: r.month,
      amount: r.amount,
      paymentDate: r.paymentDate.toISOString(),
      paymentMethod: r.paymentMethod,
      transactionId: r.transactionId,
      fileUrl: r.fileUrl,
      fileName: r.fileName,
      fileSize: r.fileSize,
      fileType: r.fileType,
      status: r.status,
      adminNotes: r.adminNotes,
      createdAt: r.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, receipts: formatted });
  } catch (error) {
    console.error('Error fetching receipts:', error);
    return NextResponse.json({ error: 'Failed to fetch receipts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const contentType = request.headers.get('content-type') || '';
    let studentId = '';
    let paymentId: string | null = null;
    let month = '';
    let amount = '';
    let paymentDate = '';
    let paymentMethod = 'UPI';
    let transactionId = '';
    let fileUrl = '';
    let fileName = '';
    let fileType = 'image/jpeg';
    let fileSize = 1048576;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      studentId = (formData.get('studentId') as string) || '';
      paymentId = (formData.get('paymentId') as string) || null;
      month = (formData.get('month') as string) || '';
      amount = (formData.get('amount') as string) || '';
      paymentDate = (formData.get('paymentDate') as string) || '';
      paymentMethod = (formData.get('paymentMethod') as string) || 'UPI';
      transactionId = (formData.get('transactionId') as string) || '';

      const uploadedFile = formData.get('file') as File | null;
      if (
        uploadedFile &&
        typeof uploadedFile === 'object' &&
        'arrayBuffer' in uploadedFile &&
        uploadedFile.size > 0
      ) {
        fileType = uploadedFile.type || 'image/jpeg';
        fileSize = uploadedFile.size || 1024;
        fileName = `${Date.now()}_${uploadedFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
        if (!allowedTypes.includes(fileType)) {
          return NextResponse.json(
            { error: 'Invalid file format. Only JPG, PNG, WEBP, and PDF documents are allowed.' },
            { status: 400 }
          );
        }
        if (fileSize > 5 * 1024 * 1024) {
          return NextResponse.json({ error: 'File size exceeds maximum 5MB limit.' }, { status: 400 });
        }

        const bytes = await uploadedFile.arrayBuffer();
        const buffer = Buffer.from(bytes);

        try {
          const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'receipts');
          await mkdir(uploadDir, { recursive: true });
          await writeFile(path.join(uploadDir, fileName), buffer);
          fileUrl = `/uploads/receipts/${fileName}`;
        } catch {
          // Read-only filesystem fallback (e.g. Vercel serverless)
          fileUrl = `data:${fileType};base64,${buffer.toString('base64')}`;
        }
      }
    } else {
      const body = await request.json();
      studentId = body.studentId || '';
      paymentId = body.paymentId || null;
      month = body.month || '';
      amount = body.amount !== undefined ? String(body.amount) : '';
      paymentDate = body.paymentDate || '';
      paymentMethod = body.paymentMethod || 'UPI';
      transactionId = body.transactionId || '';
      fileUrl = body.fileUrl || '';
      fileName = body.fileName || '';
      fileType = body.fileType || 'image/jpeg';
      fileSize = body.fileSize || 1048576;
    }

    if (!isAdminRole(user.role)) {
      if (!user.studentId) {
        return NextResponse.json({ error: 'Student profile not found.' }, { status: 404 });
      }
      studentId = user.studentId;
    }

    const parsedAmount = parseFloat(amount);
    if (!studentId || !month.trim() || isNaN(parsedAmount) || parsedAmount <= 0 || !transactionId.trim()) {
      return NextResponse.json(
        { error: 'Student, month, valid amount, and transaction ID are required.' },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    if (!fileName) {
      fileName = `Receipt_${month.trim().replace(/\s+/g, '_')}_${transactionId.trim()}.txt`;
    }
    if (!fileUrl) {
      fileType = 'text/plain';
    }

    // Only link paymentId if that payment does not already have a receipt
    let safePaymentId: string | null = null;
    if (paymentId) {
      const existingOnPay = await prisma.receipt.findUnique({ where: { paymentId } });
      if (!existingOnPay) safePaymentId = paymentId;
    }

    const receipt = await prisma.receipt.create({
      data: {
        studentId,
        paymentId: safePaymentId,
        month: month.trim(),
        amount: parsedAmount,
        paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        paymentMethod: paymentMethod || 'UPI',
        transactionId: transactionId.trim(),
        fileUrl,
        fileName,
        fileType,
        fileSize,
        status: 'PENDING',
        adminNotes: 'Uploaded by resident. Awaiting verification.',
      },
    });

    await prisma.notification.create({
      data: {
        title: 'New Receipt Uploaded',
        message: `${student.fullName} uploaded a payment receipt of ₹${parsedAmount.toLocaleString('en-IN')} for ${month.trim()}.`,
        type: 'PAYMENT_RECEIVED',
        link: '/receipts',
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'RECEIPT_UPLOADED',
      entityType: 'Receipt',
      entityId: receipt.id,
      details: `Uploaded payment proof of ₹${parsedAmount} for ${month.trim()} (Ref: ${transactionId.trim()})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: 'Receipt uploaded successfully. Admin will review and verify.',
      receipt,
    });
  } catch (error) {
    console.error('Error creating receipt:', error);
    return NextResponse.json({ error: 'Failed to upload receipt' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { receiptId, action, adminNotes } = await request.json();

    if (!receiptId || !action) {
      return NextResponse.json(
        { error: 'Receipt ID and action (APPROVE or REJECT) are required' },
        { status: 400 }
      );
    }

    const receipt = await prisma.receipt.findUnique({
      where: { id: receiptId },
      include: { student: true, payment: true },
    });

    if (!receipt) {
      return NextResponse.json({ error: 'Receipt not found' }, { status: 404 });
    }

    const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';

    await prisma.$transaction(async (tx) => {
      let targetPaymentId = receipt.paymentId;

      if (action === 'APPROVE') {
        let matchPayment = targetPaymentId
          ? await tx.payment.findUnique({ where: { id: targetPaymentId } })
          : await tx.payment.findFirst({
              where: { studentId: receipt.studentId, month: receipt.month },
            });

        if (matchPayment) {
          targetPaymentId = matchPayment.id;
          const totalPaid =
            receipt.paymentId === matchPayment.id
              ? Math.max(matchPayment.amountPaid, receipt.amount)
              : matchPayment.amountPaid + receipt.amount;
          const payStatus = totalPaid < matchPayment.amount ? 'PARTIALLY_PAID' : 'PAID';

          await tx.payment.update({
            where: { id: matchPayment.id },
            data: {
              status: payStatus,
              amountPaid: totalPaid,
              paymentDate: receipt.paymentDate,
              paymentMethod: receipt.paymentMethod,
              transactionId: receipt.transactionId,
            },
          });

          await tx.feeRecord.upsert({
            where: { studentId_month: { studentId: matchPayment.studentId, month: matchPayment.month } },
            update: {
              paymentId: matchPayment.id,
              amountPaid: totalPaid,
              status: payStatus,
            },
            create: {
              studentId: matchPayment.studentId,
              paymentId: matchPayment.id,
              month: matchPayment.month,
              monthIndex: matchPayment.monthIndex,
              year: matchPayment.year,
              amountDue: matchPayment.amount,
              amountPaid: totalPaid,
              dueDate: matchPayment.dueDate,
              status: payStatus,
            },
          });
        }
      }

      const canLinkPayment =
        action === 'APPROVE' &&
        targetPaymentId &&
        !(await tx.receipt.findFirst({
          where: { paymentId: targetPaymentId, id: { not: receiptId } },
        }));

      await tx.receipt.update({
        where: { id: receiptId },
        data: {
          status: newStatus,
          ...(canLinkPayment ? { paymentId: targetPaymentId } : {}),
          adminNotes:
            adminNotes ||
            (action === 'APPROVE' ? 'Verified by Admin' : 'Rejected - Details could not be verified'),
        },
      });

      await tx.notification.create({
        data: {
          title: `Receipt ${action === 'APPROVE' ? 'Approved' : 'Rejected'}`,
          message: `Receipt for ${receipt.month} (₹${receipt.amount.toLocaleString('en-IN')}) was ${
            action === 'APPROVE' ? 'approved' : 'rejected'
          }.`,
          type: 'PAYMENT_RECEIVED',
          link: '/receipts',
        },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: action === 'APPROVE' ? 'RECEIPT_APPROVED' : 'RECEIPT_REJECTED',
      entityType: 'Receipt',
      entityId: receiptId,
      details: `${newStatus} receipt for ${receipt.student.fullName} (${receipt.month}, ₹${receipt.amount})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: `Receipt has been marked as ${newStatus}.`,
    });
  } catch (error) {
    console.error('Error updating receipt:', error);
    return NextResponse.json({ error: 'Failed to update receipt' }, { status: 500 });
  }
}
