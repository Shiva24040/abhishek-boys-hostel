import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { ensureMonthlyBillingRecords } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { cycle } = await ensureMonthlyBillingRecords();
    const currentMonth = cycle.month;

    const totalRooms = await prisma.room.count();
    const totalBeds = await prisma.bed.count();
    const occupiedBeds = await prisma.bed.count({ where: { isOccupied: true } });
    const availableBeds = totalBeds - occupiedBeds;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    const totalStudents = await prisma.student.count({
      where: { status: { in: ['ACTIVE', 'NOTICE_PERIOD'] } },
    });
    const activeStudents = await prisma.student.count({ where: { status: 'ACTIVE' } });
    const noticeStudents = await prisma.student.count({ where: { status: 'NOTICE_PERIOD' } });
    const leftStudents = await prisma.student.count({ where: { status: 'LEFT' } });

    const monthPayments = await prisma.payment.findMany({
      where: { month: currentMonth },
      include: {
        student: {
          include: { room: true, bed: true },
        },
      },
    });

    let totalExpected = 0;
    let totalCollected = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    const pendingStudentsList: any[] = [];

    monthPayments.forEach((p) => {
      totalExpected += p.amount;
      totalCollected += p.amountPaid;
      if (p.status === 'PAID') {
        paidCount++;
      } else if (p.status === 'OVERDUE') {
        overdueCount++;
        pendingStudentsList.push({
          id: p.id,
          studentRecordId: p.student.id,
          studentId: p.student.studentId,
          studentName: p.student.fullName,
          roomNumber: p.student.room?.roomNumber || '—',
          bedNumber: p.student.bed?.bedNumber || '—',
          amount: p.amount,
          amountPaid: p.amountPaid,
          balance: Math.max(0, p.amount - p.amountPaid),
          status: p.status,
          dueDate: p.dueDate,
          phone: p.student.phone,
        });
      } else {
        pendingCount++;
        pendingStudentsList.push({
          id: p.id,
          studentRecordId: p.student.id,
          studentId: p.student.studentId,
          studentName: p.student.fullName,
          roomNumber: p.student.room?.roomNumber || '—',
          bedNumber: p.student.bed?.bedNumber || '—',
          amount: p.amount,
          amountPaid: p.amountPaid,
          balance: Math.max(0, p.amount - p.amountPaid),
          status: p.status,
          dueDate: p.dueDate,
          phone: p.student.phone,
        });
      }
    });

    const totalPending = Math.max(0, totalExpected - totalCollected);

    // Floor-wise breakdown
    const rooms = await prisma.room.findMany({
      include: { beds: true },
    });

    const floorMap: { [key: number]: { floor: number; totalBeds: number; occupiedBeds: number; roomsCount: number } } = {};
    rooms.forEach((r) => {
      if (!floorMap[r.floor]) {
        floorMap[r.floor] = { floor: r.floor, totalBeds: 0, occupiedBeds: 0, roomsCount: 0 };
      }
      floorMap[r.floor].roomsCount += 1;
      floorMap[r.floor].totalBeds += r.beds.length;
      floorMap[r.floor].occupiedBeds += r.beds.filter((b) => b.isOccupied).length;
    });

    const floorBreakdown = Object.values(floorMap).sort((a, b) => a.floor - b.floor);

    const recentStudents = await prisma.student.findMany({
      take: 4,
      orderBy: { createdAt: 'desc' },
      include: { room: true, bed: true },
    });

    const recentPayments = await prisma.payment.findMany({
      take: 5,
      where: { status: 'PAID' },
      orderBy: { paymentDate: 'desc' },
      include: {
        student: {
          include: { room: true, bed: true },
        },
      },
    });

    const recentComplaints = await prisma.complaint.findMany({
      take: 4,
      orderBy: { createdAt: 'desc' },
    });

    const recentAnnouncements = await prisma.announcement.findMany({
      take: 3,
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayVisitors = await prisma.visitor.findMany({
      where: { visitDate: { gte: startOfToday } },
      take: 5,
      orderBy: { createdAt: 'desc' },
    });

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = days[new Date().getDay()];
    const todayMenu = await prisma.mealMenu.findUnique({
      where: { dayOfWeek: currentDay },
    });

    const hostelSetting = await prisma.hostelSetting.findFirst();

    // Monthly statistics across recorded billing cycles + admissions + complaints
    const allPaymentsForStats = await prisma.payment.findMany({
      select: { month: true, monthIndex: true, year: true, amount: true, amountPaid: true, status: true },
    });
    const monthBucket = new Map<
      string,
      { month: string; sortKey: number; expected: number; collected: number; pending: number; paidCount: number }
    >();
    for (const p of allPaymentsForStats) {
      const existing = monthBucket.get(p.month) || {
        month: p.month,
        sortKey: p.year * 100 + p.monthIndex,
        expected: 0,
        collected: 0,
        pending: 0,
        paidCount: 0,
      };
      existing.expected += p.amount;
      existing.collected += p.amountPaid;
      existing.pending += Math.max(0, p.amount - p.amountPaid);
      if (p.status === 'PAID') existing.paidCount += 1;
      monthBucket.set(p.month, existing);
    }
    const monthlyStats = Array.from(monthBucket.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(-6)
      .map((m) => ({
        month: m.month.replace(/(\w+)\s(\d{4})/, (_, mon, yr) => `${mon.slice(0, 3)} ${yr.slice(2)}`),
        fullMonth: m.month,
        expected: m.expected,
        collected: m.collected,
        pending: m.pending,
        paidCount: m.paidCount,
      }));

    return NextResponse.json({
      success: true,
      stats: {
        totalRooms,
        totalBeds,
        occupiedBeds,
        availableBeds,
        occupancyRate,
        totalStudents,
        activeStudents,
        noticeStudents,
        leftStudents,
        currentMonth,
        hostelName: hostelSetting?.hostelName || 'Abhishek Boys Hostel',
        defaultMonthlyFee: hostelSetting?.defaultMonthlyFee || 5000,
        fees: {
          expected: totalExpected,
          collected: totalCollected,
          pending: totalPending,
          paidCount,
          pendingCount,
          overdueCount,
        },
        pendingStudents: pendingStudentsList,
        floorBreakdown,
        recentStudents,
        recentPayments,
        recentComplaints,
        recentAnnouncements,
        todayVisitors,
        todayMenu,
        monthlyStats,
      },
    });
  } catch (error) {
    console.error('Error in dashboard stats:', error);
    return NextResponse.json({ success: false, error: 'Failed to calculate stats' }, { status: 500 });
  }
}
