import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin, validateIndianPhone } from '@/lib/auth';

export async function POST(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { paymentId, channel } = await request.json();

    if (!paymentId) {
      return NextResponse.json({ error: 'Payment ID is required' }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        student: {
          include: { room: true, bed: true },
        },
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    const [hostel, paymentSetting] = await Promise.all([
      prisma.hostelSetting.findFirst(),
      prisma.paymentSetting.findFirst({ orderBy: { updatedAt: 'desc' } }),
    ]);

    const hostelName = hostel?.hostelName || 'Abhishek Boys Hostel';
    const upiId = paymentSetting?.upiId || hostel?.upiId || 'aice1@ibl';
    const dueAmount = Math.max(0, payment.amount - payment.amountPaid);

    const messageText =
      `Dear ${payment.student.fullName},\n\nThis is a friendly fee reminder from *${hostelName}*.\n\n` +
      `📋 Room: ${payment.student.room?.roomNumber || '—'} / ${payment.student.bed?.bedNumber || '—'}\n` +
      `🗓️ Month: ${payment.month}\n` +
      `💰 Amount Due: ₹${dueAmount.toLocaleString('en-IN')}\n` +
      `⏰ Due Date: ${new Date(payment.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}\n` +
      `💳 UPI ID: ${upiId}\n\n` +
      `Please clear the dues and upload the payment receipt on the portal.\nThank you!`;

    const phoneCheck = validateIndianPhone(payment.student.phone);
    const waPhone = phoneCheck.isValid
      ? phoneCheck.normalized.replace('+', '')
      : payment.student.phone.replace(/[^0-9]/g, '');
    const whatsappUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(messageText)}`;

    await prisma.notification.create({
      data: {
        title: `Fee Reminder Sent: ${payment.student.fullName}`,
        message: `Reminder generated for ${payment.month} (₹${dueAmount.toLocaleString('en-IN')}) via ${channel || 'Portal/WhatsApp'}.`,
        type: 'FEE_DUE',
        link: '/fees',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Fee reminder prepared for ${payment.student.fullName}`,
      reminder: {
        studentName: payment.student.fullName,
        studentPhone: payment.student.phone,
        month: payment.month,
        dueAmount,
        dueDate: payment.dueDate,
        messageText,
        whatsappUrl,
        channel: channel || 'WHATSAPP',
        gatewayNotice: process.env.WHATSAPP_API_KEY
          ? 'Live gateway configured'
          : 'Third-party SMS/WhatsApp direct gateway is not configured with an API key. You can use the generated WhatsApp Web link or copy the formatted reminder message.',
      },
    });
  } catch (error) {
    console.error('Error sending fee reminder:', error);
    return NextResponse.json({ error: 'Failed to process fee reminder' }, { status: 500 });
  }
}
