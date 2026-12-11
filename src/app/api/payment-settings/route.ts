import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin, requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    let setting = await prisma.paymentSetting.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    if (!setting) {
      setting = await prisma.paymentSetting.create({
        data: {
          upiId: 'aice1@ibl',
          phoneNumber: '7658918627',
          paymentName: 'Abhishek Boys Hostel',
          qrCodeUrl: '/images/phonepe-qr.jpg',
          instructions:
            'Scan the PhonePe QR or pay via UPI ID aice1@ibl (+91 76589 18627 - HOLKUNDE MAHESH). Submit your UTR / Transaction ID for verification.',
          isActive: true,
        },
      });
    } else if (!setting.qrCodeUrl || setting.qrCodeUrl.includes('api.qrserver.com')) {
      setting = await prisma.paymentSetting.update({
        where: { id: setting.id },
        data: { qrCodeUrl: '/images/phonepe-qr.jpg' },
      });
    }

    return NextResponse.json({
      success: true,
      paymentSetting: setting,
    });
  } catch (error: any) {
    console.error('Error fetching payment settings:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch payment settings' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { upiId, phoneNumber, paymentName, qrCodeUrl, instructions, isActive } = body;

    if (!upiId || !phoneNumber || !paymentName) {
      return NextResponse.json(
        { success: false, error: 'UPI ID, Phone Number, and Payment Name are required.' },
        { status: 400 }
      );
    }

    let setting = await prisma.paymentSetting.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    if (setting) {
      setting = await prisma.paymentSetting.update({
        where: { id: setting.id },
        data: {
          upiId: String(upiId).trim(),
          phoneNumber: String(phoneNumber).trim(),
          paymentName: String(paymentName).trim(),
          qrCodeUrl: qrCodeUrl !== undefined ? qrCodeUrl : setting.qrCodeUrl,
          instructions: instructions !== undefined ? String(instructions).trim() : setting.instructions,
          isActive: typeof isActive === 'boolean' ? isActive : true,
        },
      });
    } else {
      setting = await prisma.paymentSetting.create({
        data: {
          upiId: String(upiId).trim(),
          phoneNumber: String(phoneNumber).trim(),
          paymentName: String(paymentName).trim(),
          qrCodeUrl: qrCodeUrl || null,
          instructions: instructions ? String(instructions).trim() : null,
          isActive: typeof isActive === 'boolean' ? isActive : true,
        },
      });
    }

    try {
      await prisma.hostelSetting.updateMany({
        data: { upiId: setting.upiId },
      });
    } catch {}

    return NextResponse.json({
      success: true,
      message: 'Payment settings successfully updated.',
      paymentSetting: setting,
    });
  } catch (error: any) {
    console.error('Error updating payment settings:', error);
    return NextResponse.json({ success: false, error: 'Failed to update payment settings' }, { status: 500 });
  }
}
