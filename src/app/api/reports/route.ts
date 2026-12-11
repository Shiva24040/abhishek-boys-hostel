import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getBillingCycleInfo, getSelectableMonths } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const currentCycle = getBillingCycleInfo();
    const month = searchParams.get('month') || currentCycle.month;

    const [rooms, payments, distinctMonths, setting, allStudents] = await Promise.all([
      prisma.room.findMany({
        orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
        include: {
          beds: {
            include: { student: true },
          },
        },
      }),
      prisma.payment.findMany({
        where: { month },
        include: {
          student: {
            include: { room: true, bed: true },
          },
        },
      }),
      prisma.payment.findMany({
        distinct: ['month'],
        select: { month: true },
      }),
      prisma.hostelSetting.findFirst(),
      prisma.student.findMany({
        orderBy: { joiningDate: 'desc' },
        include: { room: true, bed: true },
      }),
    ]);

    const totalRooms = rooms.length;
    let totalBeds = 0;
    let occupiedBeds = 0;

    const roomDetails = rooms.map((r) => {
      const occ = r.beds.filter((b) => b.isOccupied).length;
      totalBeds += r.beds.length;
      occupiedBeds += occ;
      return {
        roomNumber: r.roomNumber,
        floor: r.floor,
        totalBeds: r.beds.length,
        occupiedBeds: occ,
        availableBeds: r.beds.length - occ,
        occupants: r.beds
          .filter((b) => b.isOccupied && b.student)
          .map((b) => b.student?.fullName)
          .join(', '),
      };
    });

    let totalExpected = 0;
    let totalCollected = 0;
    let overdueAmount = 0;

    payments.forEach((p) => {
      totalExpected += p.amount;
      totalCollected += p.amountPaid;
      if (p.status === 'OVERDUE') {
        overdueAmount += Math.max(0, p.amount - p.amountPaid);
      }
    });

    const totalPending = Math.max(0, totalExpected - totalCollected);

    const activeStudents = allStudents.filter((s) => s.status === 'ACTIVE').length;
    const noticeStudents = allStudents.filter((s) => s.status === 'NOTICE_PERIOD').length;
    const leftStudents = allStudents.filter((s) => s.status === 'LEFT').length;

    const collegeDist: { [key: string]: number } = {};
    allStudents.forEach((s) => {
      if (s.status !== 'LEFT') {
        collegeDist[s.collegeName] = (collegeDist[s.collegeName] || 0) + 1;
      }
    });

    const pendingFees = payments
      .filter((p) => p.status !== 'PAID')
      .map((p) => ({
        studentName: p.student.fullName,
        studentId: p.student.studentId,
        phone: p.student.phone,
        room: p.student.room?.roomNumber || '—',
        bed: p.student.bed?.bedNumber || '—',
        month: p.month,
        amount: p.amount,
        amountPaid: p.amountPaid,
        balance: Math.max(0, p.amount - p.amountPaid),
        dueDate: p.dueDate.toISOString(),
        status: p.status,
      }));

    const admissions = allStudents.map((s) => ({
      studentId: s.studentId,
      fullName: s.fullName,
      phone: s.phone,
      email: s.email || '—',
      collegeName: s.collegeName,
      course: s.course,
      room: s.room?.roomNumber || 'Unassigned',
      bed: s.bed?.bedNumber || '—',
      joiningDate: s.joiningDate.toISOString(),
      leavingDate: s.leavingDate ? s.leavingDate.toISOString() : null,
      monthlyFee: s.monthlyFee,
      securityDeposit: s.securityDeposit,
      status: s.status,
    }));

    return NextResponse.json({
      success: true,
      reportMonth: month,
      availableMonths: getSelectableMonths(distinctMonths.map((d) => d.month)),
      hostelSettings: {
        hostelName: setting?.hostelName || 'Abhishek Boys Hostel',
        address: setting?.address || 'Opposite Iyengar Bakery, Meerpet Chowrasta / X Road, Hyderabad – 500097',
        phone: setting?.phone || '+91 76589 18627',
      },
      occupancy: {
        totalRooms,
        totalBeds,
        occupiedBeds,
        availableBeds: totalBeds - occupiedBeds,
        rate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
        roomDetails,
      },
      fees: {
        totalExpected,
        totalCollected,
        totalPending,
        overdueAmount,
        collectionRate: totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0,
        paymentRecords: payments.map((p) => ({
          studentName: p.student.fullName,
          studentId: p.student.studentId,
          room: p.student.room?.roomNumber || '—',
          bed: p.student.bed?.bedNumber || '—',
          amount: p.amount,
          amountPaid: p.amountPaid,
          status: p.status,
          paymentDate: p.paymentDate ? p.paymentDate.toISOString() : null,
          method: p.paymentMethod || '—',
        })),
        pendingFees,
      },
      students: {
        total: activeStudents + noticeStudents,
        active: activeStudents,
        notice: noticeStudents,
        left: leftStudents,
        collegeBreakdown: Object.entries(collegeDist).map(([name, count]) => ({ name, count })),
        admissions,
      },
    });
  } catch (error) {
    console.error('Error generating reports:', error);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
