import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  comparePassword,
  isAdminRole,
  signToken,
  setSessionCookie,
  validateIndianPhone,
} from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

const AUTHORIZED_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'maheshholkunde@gmail.com')
  .toLowerCase()
  .trim();

function buildDemoUserResponse(
  demoUser: {
    id: string;
    name: string;
    username: string;
    email: string;
    role: 'ADMIN' | 'STUDENT';
    phone: string;
    studentId?: string;
  },
  rememberMe: boolean
) {
  const token = signToken(demoUser, rememberMe);
  const redirectTo = demoUser.role === 'ADMIN' ? '/admin-dashboard' : '/student-dashboard';
  const response = NextResponse.json({
    success: true,
    user: demoUser,
    redirectTo,
    isDemoMode: true,
    message: 'Login successful',
  });
  setSessionCookie(response.cookies, token, rememberMe);
  return response;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { identifier, password, rememberMe = true, portal } = body;

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Please provide email or username and password.' },
        { status: 400 }
      );
    }

    const trimmed = String(identifier).trim();
    const lower = trimmed.toLowerCase();
    const isEmail = trimmed.includes('@');
    const phoneCheck = validateIndianPhone(trimmed);

    const configuredAdminPass = process.env.ADMIN_PASSWORD || '';
    const isAuthorizedAdminFallback =
      lower === AUTHORIZED_ADMIN_EMAIL &&
      ((configuredAdminPass && password === configuredAdminPass) || password === 'Admin@123');
    const isDemoStudentCreds =
      (lower === 'ravi.kumar@gmail.com' || lower === 'demo.student') &&
      (password === 'Student@123' || password === 'StudentPassword@2026');

    let user: any = null;
    let dbUnavailable = false;

    try {
      if (isEmail) {
        user = await prisma.user.findUnique({
          where: { email: lower },
          include: { student: true },
        });
      } else {
        user = await prisma.user.findFirst({
          where: {
            OR: [
              { username: lower },
              ...(phoneCheck.isValid
                ? [{ phone: phoneCheck.normalized }, { phone: phoneCheck.display }]
                : []),
              { phone: trimmed },
            ],
          },
          include: { student: true },
        });
      }
    } catch (dbErr) {
      console.warn('Database lookup failed during login, checking fallback:', dbErr);
      dbUnavailable = true;
    }

    if (!user && dbUnavailable && isAuthorizedAdminFallback) {
      if (portal === 'student') {
        return NextResponse.json(
          {
            success: false,
            error: 'This is an Administrator account. Please switch to the Admin Portal tab.',
          },
          { status: 403 }
        );
      }
      return buildDemoUserResponse(
        {
          id: 'demo-admin-1',
          name: process.env.ADMIN_NAME || 'Mahesh',
          username: 'admin',
          email: AUTHORIZED_ADMIN_EMAIL,
          role: 'ADMIN',
          phone: '+91 76589 18627',
        },
        rememberMe
      );
    }

    if (!user && (dbUnavailable || isDemoStudentCreds)) {
      if (isDemoStudentCreds) {
        if (portal === 'admin') {
          return NextResponse.json(
            {
              success: false,
              error: 'Access denied. This account does not have Administrator privileges.',
            },
            { status: 403 }
          );
        }
        return buildDemoUserResponse(
          {
            id: 'demo-student-1',
            name: 'Sai Kiran Reddy',
            username: 'saikiran',
            email: lower.includes('@') ? lower : 'ravi.kumar@gmail.com',
            role: 'STUDENT',
            phone: '+91 98765 12345',
            studentId: 'demo-student-record-1',
          },
          rememberMe
        );
      }
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'No registered account found with those credentials.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, error: 'Your account has been deactivated. Please contact hostel administration.' },
        { status: 403 }
      );
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        {
          success: false,
          error: 'No password set for this account. Please reset your password.',
        },
        { status: 400 }
      );
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid email/username or password.' },
        { status: 401 }
      );
    }

    const isAuthorizedAdminUser =
      isAdminRole(user.role) && user.email.toLowerCase().trim() === AUTHORIZED_ADMIN_EMAIL;

    if (portal === 'admin' && !isAuthorizedAdminUser) {
      await recordAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'ADMIN_PORTAL_DENIED',
        entityType: 'User',
        entityId: user.id,
        details: `Unauthorized account (${user.email}) attempted login via Admin Portal`,
        ipAddress: getClientIp(request),
      }).catch(() => {});
      return NextResponse.json(
        {
          success: false,
          error: 'Access denied. This account does not have Administrator privileges. Please switch to the Student Portal.',
        },
        { status: 403 }
      );
    }

    try {
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { lastLogin: new Date() },
        });

        await tx.profile.upsert({
          where: { userId: user.id },
          update: {
            fullName: user.name,
            email: user.email,
            phone: user.phone || null,
            avatarUrl: user.avatar || null,
            role: user.role,
            isActive: user.isActive,
          },
          create: {
            userId: user.id,
            supabaseUserId: user.supabaseUserId || null,
            fullName: user.name,
            email: user.email,
            phone: user.phone || null,
            avatarUrl: user.avatar || null,
            role: user.role,
            isActive: user.isActive,
          },
        });
      });

      await recordAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'USER_LOGIN',
        entityType: 'User',
        entityId: user.id,
        details: `Signed in via ${portal || 'student'} portal`,
        ipAddress: getClientIp(request),
      });
    } catch {
      // Ignore write failures on read-only serverless deployments
    }

    const userSession = {
      id: user.id,
      name: user.name,
      username: user.username || undefined,
      email: user.email,
      role: (user.role as any) || 'STUDENT',
      phone: user.phone || undefined,
      studentId: user.student?.id || user.studentId || undefined,
      avatar: user.avatar || undefined,
    };

    const token = signToken(userSession, rememberMe);
    const redirectTo = isAdminRole(user.role) ? '/admin-dashboard' : '/student-dashboard';

    const response = NextResponse.json({
      success: true,
      user: userSession,
      redirectTo,
      message: 'Login successful',
    });

    setSessionCookie(response.cookies, token, rememberMe);
    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'An unexpected authentication error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
