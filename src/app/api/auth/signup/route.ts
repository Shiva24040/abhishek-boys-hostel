import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword, signToken, setSessionCookie, validateIndianPhone } from '@/lib/auth';
import { getBillingCycleInfo } from '@/lib/billing';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_.-]{3,24}$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      email,
      phone,
      username,
      password,
      confirmPassword,
      collegeName,
      course,
      year,
      studentCode,
    } = body;

    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    if (cleanName.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Full name is required (minimum 2 characters).' },
        { status: 400 }
      );
    }

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const phoneCheck = validateIndianPhone(String(phone || ''));
    if (!phoneCheck.isValid) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    const cleanUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!USERNAME_REGEX.test(cleanUsername) || !/[a-z]/.test(cleanUsername)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Username must be 3–24 characters using letters, numbers, dots, hyphens, or underscores (and include at least one letter).',
        },
        { status: 400 }
      );
    }

    if (typeof password !== 'string' || password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'Password and Confirm Password do not match.' },
        { status: 400 }
      );
    }

    const [existingEmail, existingUsername, existingPhone] = await Promise.all([
      prisma.user.findUnique({ where: { email: cleanEmail } }),
      prisma.user.findUnique({ where: { username: cleanUsername } }),
      prisma.user.findFirst({
        where: {
          OR: [
            { phone: phoneCheck.normalized },
            { phone: phoneCheck.display },
            { phone: String(phone || '').trim() },
          ],
        },
      }),
    ]);

    if (existingEmail) {
      return NextResponse.json(
        { success: false, error: 'An account with this email address already exists. Please sign in.' },
        { status: 409 }
      );
    }

    if (existingUsername) {
      return NextResponse.json(
        { success: false, error: 'This username is already taken. Please choose another username.' },
        { status: 409 }
      );
    }

    if (existingPhone) {
      return NextResponse.json(
        { success: false, error: 'An account with this mobile number already exists.' },
        { status: 409 }
      );
    }

    if (studentCode?.trim()) {
      const codeExists = await prisma.student.findUnique({ where: { studentId: studentCode.trim() } });
      if (codeExists) {
        return NextResponse.json(
          { success: false, error: 'This student ID code is already registered.' },
          { status: 409 }
        );
      }
    }

    const setting = await prisma.hostelSetting.findFirst();
    const defaultFee = setting?.defaultMonthlyFee || 5000;
    const cycle = getBillingCycleInfo(new Date(), setting?.feeDueDay ?? 5);
    const passwordHash = await hashPassword(password);

    const { student, user } = await prisma.$transaction(async (tx) => {
      let generatedCode = studentCode?.trim();
      if (!generatedCode) {
        const yearNum = new Date().getFullYear();
        let seq = (await tx.student.count()) + 1;
        while (true) {
          const candidate = `ABH-${yearNum}-${String(seq).padStart(3, '0')}`;
          const exists = await tx.student.findUnique({ where: { studentId: candidate } });
          if (!exists) {
            generatedCode = candidate;
            break;
          }
          seq += 1;
        }
      }

      const createdStudent = await tx.student.create({
        data: {
          studentId: generatedCode,
          fullName: cleanName,
          email: cleanEmail,
          phone: phoneCheck.display,
          parentName: 'Pending Parent Details',
          parentPhone: phoneCheck.display,
          collegeName: collegeName?.trim() || 'College / University',
          course: course?.trim() || 'Degree Course',
          year: year?.trim() || '1st Year',
          address: 'Hostel Resident',
          emergencyContact: phoneCheck.display,
          status: 'ACTIVE',
          monthlyFee: defaultFee,
          securityDeposit: defaultFee,
          roomId: null,
          bedId: null,
        },
      });

      const createdUser = await tx.user.create({
        data: {
          name: cleanName,
          email: cleanEmail,
          username: cleanUsername,
          phone: phoneCheck.display,
          passwordHash,
          role: 'STUDENT',
          studentId: createdStudent.id,
          emailVerified: null,
          phoneVerified: null,
          authProvider: 'credentials',
          isActive: true,
          lastLogin: new Date(),
        },
      });

      const createdPayment = await tx.payment.create({
        data: {
          studentId: createdStudent.id,
          month: cycle.month,
          monthIndex: cycle.monthIndex,
          year: cycle.year,
          amount: defaultFee,
          amountPaid: 0,
          dueDate: cycle.dueDate,
          status: 'PENDING',
          remarks: `Initial hostel fee (${cycle.month})`,
        },
      });

      await tx.feeRecord.create({
        data: {
          studentId: createdStudent.id,
          paymentId: createdPayment.id,
          month: cycle.month,
          monthIndex: cycle.monthIndex,
          year: cycle.year,
          amountDue: defaultFee,
          amountPaid: 0,
          dueDate: cycle.dueDate,
          status: 'PENDING',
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

      await tx.notification.create({
        data: {
          title: 'New Student Registered',
          message: `${cleanName} (@${cleanUsername}) registered online (${cleanEmail}). Pending room & bed allocation.`,
          type: 'STUDENT_REGISTERED',
          link: `/students/${createdStudent.id}`,
        },
      });

      return { student: createdStudent, user: createdUser };
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: 'STUDENT',
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      details: `Self-registered student account (${student.studentId})`,
      ipAddress: getClientIp(request),
    });

    const userSession = {
      id: user.id,
      name: user.name,
      username: user.username || cleanUsername,
      email: user.email,
      role: 'STUDENT' as const,
      phone: user.phone || undefined,
      studentId: student.id,
    };

    const token = signToken(userSession, true);
    const response = NextResponse.json({
      success: true,
      user: userSession,
      redirectTo: '/student',
      message: 'Account created successfully! Welcome to Abhishek Boys Hostel.',
    });

    setSessionCookie(response.cookies, token, true);
    return response;
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Email, username, or mobile number is already registered.' },
        { status: 409 }
      );
    }
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: 'Registration failed due to a server error. Please try again.' },
      { status: 500 }
    );
  }
}
