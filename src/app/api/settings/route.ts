import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin, requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    let settings = await prisma.hostelSetting.findFirst();
    if (!settings) {
      settings = await prisma.hostelSetting.create({
        data: {
          id: 'default',
          hostelName: 'Abhishek Boys Hostel',
          tagline: 'Smart Hostel Management System',
        },
      });
    }
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const {
      hostelName,
      tagline,
      address,
      phone,
      email,
      defaultMonthlyFee,
      feeDueDay,
      currency,
      upiId,
      bankAccount,
      rulesText,
    } = body;

    const existing = await prisma.hostelSetting.findFirst();
    const id = existing ? existing.id : 'default';

    const parsedFee =
      defaultMonthlyFee !== undefined && defaultMonthlyFee !== '' ? parseFloat(defaultMonthlyFee) : undefined;
    const parsedDueDay =
      feeDueDay !== undefined && feeDueDay !== '' ? parseInt(feeDueDay, 10) : undefined;

    if (parsedFee !== undefined && (isNaN(parsedFee) || parsedFee < 0)) {
      return NextResponse.json({ error: 'Invalid default monthly fee' }, { status: 400 });
    }
    if (parsedDueDay !== undefined && (isNaN(parsedDueDay) || parsedDueDay < 1 || parsedDueDay > 28)) {
      return NextResponse.json({ error: 'Due day must be between 1 and 28' }, { status: 400 });
    }

    const updated = await prisma.hostelSetting.upsert({
      where: { id },
      update: {
        hostelName: hostelName || undefined,
        tagline: tagline || undefined,
        address: address !== undefined ? address : undefined,
        phone: phone !== undefined ? phone : undefined,
        email: email !== undefined ? email : undefined,
        defaultMonthlyFee: parsedFee,
        feeDueDay: parsedDueDay,
        currency: currency || undefined,
        upiId: upiId !== undefined ? upiId : undefined,
        bankAccount: bankAccount !== undefined ? bankAccount : undefined,
        rulesText: rulesText !== undefined ? rulesText : undefined,
      },
      create: {
        id: 'default',
        hostelName: hostelName || 'Abhishek Boys Hostel',
        tagline: tagline || 'Smart Hostel Management System',
        address: address || '',
        phone: phone || '',
        email: email || '',
        defaultMonthlyFee: parsedFee ?? 5000,
        feeDueDay: parsedDueDay ?? 5,
        currency: currency || '₹',
        upiId: upiId || 'aice1@ibl',
        bankAccount: bankAccount || '',
        rulesText: rulesText || '',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Hostel settings updated successfully.',
      settings: updated,
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
