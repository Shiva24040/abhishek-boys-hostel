import prisma from './prisma';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface BillingCycleInfo {
  month: string;
  monthIndex: number;
  year: number;
  dueDate: Date;
}

/**
 * Returns the billing cycle metadata for a given date and due day of month.
 */
export function getBillingCycleInfo(date: Date = new Date(), dueDay: number = 5): BillingCycleInfo {
  const monthIndex = date.getMonth() + 1;
  const year = date.getFullYear();
  const safeDueDay = Math.min(28, Math.max(1, Number(dueDay) || 5));
  return {
    month: `${MONTH_NAMES[monthIndex - 1]} ${year}`,
    monthIndex,
    year,
    dueDate: new Date(Date.UTC(year, monthIndex - 1, safeDueDay)),
  };
}

/**
 * Parses a billing month label like "November 2026" into monthIndex, year, and dueDate.
 */
export function parseBillingMonth(monthLabel: string, dueDay: number = 5): BillingCycleInfo {
  const trimmed = String(monthLabel || '').trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length === 2) {
    const idx = MONTH_NAMES.findIndex((m) => m.toLowerCase() === parts[0].toLowerCase());
    const yr = parseInt(parts[1], 10);
    if (idx >= 0 && !isNaN(yr)) {
      const safeDueDay = Math.min(28, Math.max(1, Number(dueDay) || 5));
      return {
        month: `${MONTH_NAMES[idx]} ${yr}`,
        monthIndex: idx + 1,
        year: yr,
        dueDate: new Date(Date.UTC(yr, idx, safeDueDay)),
      };
    }
  }
  return getBillingCycleInfo(new Date(), dueDay);
}

/**
 * Generates a chronological (newest first) list of billing month options combining
 * current/recent/next months and any extra months recorded in the database.
 */
export function getSelectableMonths(extraMonths: string[] = [], referenceDate: Date = new Date()): string[] {
  const map = new Map<string, number>();

  for (let offset = 1; offset >= -5; offset--) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + offset, 1);
    const info = getBillingCycleInfo(d);
    map.set(info.month, info.year * 100 + info.monthIndex);
  }

  for (const m of extraMonths) {
    if (!m || m === 'ALL') continue;
    const info = parseBillingMonth(m);
    if (!map.has(info.month)) {
      map.set(info.month, info.year * 100 + info.monthIndex);
    }
  }

  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label]) => label);
}

export async function syncOverdueFeeStatuses(): Promise<void> {
  const now = new Date();
  await prisma.payment.updateMany({
    where: {
      dueDate: { lt: now },
      status: { in: ['PENDING', 'PARTIALLY_PAID'] },
    },
    data: { status: 'OVERDUE' },
  });
  await prisma.feeRecord.updateMany({
    where: {
      dueDate: { lt: now },
      status: { in: ['PENDING', 'PARTIALLY_PAID'] },
    },
    data: { status: 'OVERDUE' },
  });
}

/**
 * Ensures every active or notice-period resident has a monthly fee record for the specified
 * (or current) billing cycle. Safe and idempotent.
 */
export async function ensureMonthlyBillingRecords(monthLabel?: string): Promise<{
  cycle: BillingCycleInfo;
  createdCount: number;
}> {
  await syncOverdueFeeStatuses().catch(() => {});

  const settings = await prisma.hostelSetting.findFirst();
  const dueDay = settings?.feeDueDay ?? 5;
  const defaultFee = settings?.defaultMonthlyFee ?? 5000;

  const cycle = monthLabel
    ? parseBillingMonth(monthLabel, dueDay)
    : getBillingCycleInfo(new Date(), dueDay);

  const activeStudents = await prisma.student.findMany({
    where: {
      status: { in: ['ACTIVE', 'NOTICE_PERIOD'] },
    },
    select: {
      id: true,
      monthlyFee: true,
    },
  });

  if (activeStudents.length === 0) {
    return { cycle, createdCount: 0 };
  }

  const existingPayments = await prisma.payment.findMany({
    where: {
      month: cycle.month,
      studentId: { in: activeStudents.map((s) => s.id) },
    },
    select: { studentId: true },
  });

  const existingSet = new Set(existingPayments.map((p) => p.studentId));
  const missingStudents = activeStudents.filter((s) => !existingSet.has(s.id));

  if (missingStudents.length === 0) {
    return { cycle, createdCount: 0 };
  }

  const now = new Date();
  const initialStatus = cycle.dueDate < now ? 'OVERDUE' : 'PENDING';

  for (const s of missingStudents) {
    const feeAmt = s.monthlyFee || defaultFee;
    const createdPay = await prisma.payment.create({
      data: {
        studentId: s.id,
        month: cycle.month,
        monthIndex: cycle.monthIndex,
        year: cycle.year,
        amount: feeAmt,
        amountPaid: 0,
        dueDate: cycle.dueDate,
        status: initialStatus,
        remarks: `Monthly hostel fee for ${cycle.month}`,
      },
    });
    await prisma.feeRecord.upsert({
      where: { studentId_month: { studentId: s.id, month: cycle.month } },
      update: { paymentId: createdPay.id, status: initialStatus },
      create: {
        studentId: s.id,
        paymentId: createdPay.id,
        month: cycle.month,
        monthIndex: cycle.monthIndex,
        year: cycle.year,
        amountDue: feeAmt,
        amountPaid: 0,
        dueDate: cycle.dueDate,
        status: initialStatus,
      },
    });
  }

  return { cycle, createdCount: missingStudents.length };
}
