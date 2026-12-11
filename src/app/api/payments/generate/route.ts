import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { ensureMonthlyBillingRecords } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const { month } = body || {};

    const { cycle, createdCount } = await ensureMonthlyBillingRecords(month);

    return NextResponse.json({
      success: true,
      month: cycle.month,
      createdCount,
      message:
        createdCount > 0
          ? `Generated ${createdCount} fee invoice(s) for ${cycle.month}.`
          : `All active residents already have fee records for ${cycle.month}.`,
    });
  } catch (error) {
    console.error('Error generating monthly bills:', error);
    return NextResponse.json({ success: false, error: 'Failed to generate monthly bills' }, { status: 500 });
  }
}
