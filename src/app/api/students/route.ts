import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { hashPassword, requireAdmin, validateIndianPhone } from '@/lib/auth';
import { getBillingCycleInfo } from '@/lib/billing';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const roomId = searchParams.get('roomId');

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (roomId && roomId !== 'ALL') {
      where.roomId = roomId;
    }
    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { studentId: { contains: search } },
        { phone: { contains: search } },
        { collegeName: { contains: search } },
      ];
    }

    const [students, totalAll, activeAll, noticeAll, leftAll, setting] = await Promise.all([
      prisma.student.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          room: true,
          bed: true,
          payments: {
            orderBy: [{ year: 'desc' }, { monthIndex: 'desc' }],
            take: 1,
          },
        },
      }),
      prisma.student.count(),
      prisma.student.count({ where: { status: 'ACTIVE' } }),
      prisma.student.count({ where: { status: 'NOTICE_PERIOD' } }),
      prisma.student.count({ where: { status: 'LEFT' } }),
      prisma.hostelSetting.findFirst(),
    ]);

    const formatted = students.map((s) => ({
      id: s.id,
      studentId: s.studentId,
      fullName: s.fullName,
      phone: s.phone,
      email: s.email,
      parentName: s.parentName,
      parentPhone: s.parentPhone,
      collegeName: s.collegeName,
      course: s.course,
      year: s.year,
      roomId: s.roomId,
      roomNumber: s.room?.roomNumber || '—',
      bedId: s.bedId,
      bedNumber: s.bed?.bedNumber || '—',
      joiningDate: s.joiningDate.toISOString(),
      leavingDate: s.leavingDate ? s.leavingDate.toISOString() : null,
      address: s.address,
      emergencyContact: s.emergencyContact,
      profilePhoto: s.profilePhoto,
      status: s.status,
      monthlyFee: s.monthlyFee,
      securityDeposit: s.securityDeposit,
      latestPayment: s.payments[0]
        ? {
            month: s.payments[0].month,
            amount: s.payments[0].amount,
            status: s.payments[0].status,
            dueDate: s.payments[0].dueDate.toISOString(),
          }
        : null,
    }));

    return NextResponse.json({
      success: true,
      students: formatted,
      counts: {
        total: totalAll,
        active: activeAll,
        notice: noticeAll,
        left: leftAll,
      },
      defaultMonthlyFee: setting?.defaultMonthlyFee || 5000,
    });
  } catch (error) {
    console.error('Error fetching students:', error);
    return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 });
  }
}

async function generateUniqueStudentCode(tx: any): Promise<string> {
  const year = new Date().getFullYear();
  let seq = (await tx.student.count()) + 1;
  while (true) {
    const candidate = `ABH-${year}-${String(seq).padStart(3, '0')}`;
    const exists = await tx.student.findUnique({ where: { studentId: candidate } });
    if (!exists) return candidate;
    seq += 1;
  }
}

export async function POST(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const {
      fullName,
      phone,
      email,
      parentName,
      parentPhone,
      collegeName,
      course,
      year,
      bedId,
      joiningDate,
      address,
      emergencyContact,
      profilePhoto,
      idProofType,
      monthlyFee,
      securityDeposit,
    } = body;

    if (!fullName || !phone || !parentName || !parentPhone || !collegeName || !course || !bedId) {
      return NextResponse.json(
        { error: 'Please fill all required resident information and select an available bed.' },
        { status: 400 }
      );
    }

    const setting = await prisma.hostelSetting.findFirst();
    const defaultFee = setting?.defaultMonthlyFee || 5000;
    const cycle = getBillingCycleInfo(new Date(), setting?.feeDueDay ?? 5);

    const phoneCheck = validateIndianPhone(phone);
    const normalizedPhone = phoneCheck.isValid ? phoneCheck.display : phone.trim();
    const parentPhoneCheck = validateIndianPhone(parentPhone);
    const normalizedParentPhone = parentPhoneCheck.isValid ? parentPhoneCheck.display : parentPhone.trim();

    const parsedMonthlyFee = monthlyFee ? parseFloat(monthlyFee) : defaultFee;
    const parsedDeposit = securityDeposit ? parseFloat(securityDeposit) : defaultFee;
    const parsedJoiningDate = joiningDate ? new Date(joiningDate) : new Date();
    const cleanEmail = email ? email.trim().toLowerCase() : null;

    // Prevent duplicate active student registrations with same email or phone
    const duplicateStudent = await prisma.student.findFirst({
      where: {
        status: { in: ['ACTIVE', 'NOTICE_PERIOD'] },
        OR: [
          { phone: normalizedPhone },
          ...(phoneCheck.isValid ? [{ phone: phoneCheck.normalized }] : []),
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
        ],
      },
    });

    if (duplicateStudent) {
      return NextResponse.json(
        {
          error: `An active resident (${duplicateStudent.fullName} • ${duplicateStudent.studentId}) is already registered with this phone or email.`,
        },
        { status: 409 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const bed = await tx.bed.findUnique({
        where: { id: bedId },
        include: { room: true },
      });

      if (!bed) {
        return { error: 'Selected bed does not exist', status: 404 as const };
      }

      if (bed.isOccupied) {
        return {
          error: 'This bed is already occupied. Please select an available bed.',
          status: 400 as const,
        };
      }

      // Atomic conditional claim to prevent race-condition double booking
      const claimed = await tx.bed.updateMany({
        where: { id: bed.id, isOccupied: false },
        data: { isOccupied: true },
      });
      if (claimed.count === 0) {
        return {
          error: 'This bed was just assigned to another resident. Please pick another available bed.',
          status: 409 as const,
        };
      }

      const studentIdCode = await generateUniqueStudentCode(tx);

      const student = await tx.student.create({
        data: {
          studentId: studentIdCode,
          fullName: fullName.trim(),
          phone: normalizedPhone,
          email: cleanEmail,
          parentName: parentName.trim(),
          parentPhone: normalizedParentPhone,
          collegeName: collegeName.trim(),
          course: course.trim(),
          year: year || '1st Year',
          roomId: bed.roomId,
          bedId: bed.id,
          joiningDate: parsedJoiningDate,
          address: address ? address.trim() : 'Hostel Resident',
          emergencyContact: emergencyContact ? emergencyContact.trim() : normalizedParentPhone,
          profilePhoto:
            profilePhoto ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=250',
          idProofType: idProofType || 'Aadhaar Card',
          idProofUrl: null,
          status: 'ACTIVE',
          monthlyFee: parsedMonthlyFee,
          securityDeposit: parsedDeposit,
        },
      });

      await tx.bedAssignment.create({
        data: {
          studentId: student.id,
          roomId: bed.roomId,
          bedId: bed.id,
          assignedAt: parsedJoiningDate,
          isActive: true,
          assignedBy: currentAdmin.name || 'Admin',
          notes: `Initial admission to Room ${bed.room.roomNumber} - ${bed.bedNumber}`,
        },
      });

      const initialPay = await tx.payment.create({
        data: {
          studentId: student.id,
          month: cycle.month,
          monthIndex: cycle.monthIndex,
          year: cycle.year,
          amount: parsedMonthlyFee,
          amountPaid: 0,
          dueDate: cycle.dueDate,
          status: 'PENDING',
          remarks: `Initial monthly hostel fee (${cycle.month})`,
        },
      });

      await tx.feeRecord.create({
        data: {
          studentId: student.id,
          paymentId: initialPay.id,
          month: cycle.month,
          monthIndex: cycle.monthIndex,
          year: cycle.year,
          amountDue: parsedMonthlyFee,
          amountPaid: 0,
          dueDate: cycle.dueDate,
          status: 'PENDING',
        },
      });

      await tx.notification.create({
        data: {
          title: 'New Student Registered',
          message: `${student.fullName} (${student.studentId}) registered and assigned to Room ${bed.room.roomNumber} - ${bed.bedNumber}.`,
          type: 'STUDENT_REGISTERED',
          link: `/students/${student.id}`,
        },
      });

      try {
        const existingUser = await tx.user.findFirst({
          where: {
            OR: [
              ...(student.email ? [{ email: student.email }] : []),
              { phone: student.phone },
              ...(phoneCheck.isValid ? [{ phone: phoneCheck.normalized }] : []),
            ],
          },
        });

        if (existingUser) {
          await tx.user.update({
            where: { id: existingUser.id },
            data: {
              studentId: student.id,
              ...(profilePhoto ? { avatar: profilePhoto } : {}),
            },
          });
        } else {
          const initialSecret =
            typeof body.initialPassword === 'string' && body.initialPassword.length >= 8
              ? body.initialPassword
              : crypto.randomBytes(16).toString('hex');
          const defaultPasswordHash = await hashPassword(initialSecret);
          const userEmail = student.email || `${student.studentId.toLowerCase()}@student.local`;
          const baseUsername = userEmail.split('@')[0];
          const existingUsername = await tx.user.findUnique({ where: { username: baseUsername } });
          const uniqueUsername = existingUsername
            ? `${baseUsername}_${student.studentId.slice(-3).toLowerCase()}`
            : baseUsername;

          const createdUser = await tx.user.create({
            data: {
              email: userEmail,
              username: uniqueUsername,
              passwordHash: defaultPasswordHash,
              name: student.fullName,
              role: 'STUDENT',
              phone: student.phone,
              studentId: student.id,
              ...(profilePhoto ? { avatar: profilePhoto } : {}),
              isActive: true,
              emailVerified: student.email ? new Date() : null,
              phoneVerified: new Date(),
            },
          });

          await tx.profile.create({
            data: {
              userId: createdUser.id,
              fullName: createdUser.name,
              email: createdUser.email,
              phone: createdUser.phone || null,
              role: 'STUDENT',
              isActive: true,
            },
          });
        }
      } catch (userErr) {
        console.warn('Could not auto-create User account for student:', userErr);
      }

      return { student };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'STUDENT_CREATED',
      entityType: 'Student',
      entityId: result.student.id,
      details: `Registered ${result.student.fullName} (${result.student.studentId})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, student: result.student });
  } catch (error) {
    console.error('Error registering student:', error);
    return NextResponse.json({ error: 'Failed to register student' }, { status: 500 });
  }
}
