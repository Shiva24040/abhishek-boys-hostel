import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { comparePassword, hashPassword, requireAuth, signToken, setSessionCookie } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_.-]{3,24}$/;

export async function GET() {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const account = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        phone: true,
        role: true,
        avatar: true,
        lastLogin: true,
        createdAt: true,
      },
    });

    if (!account) {
      return NextResponse.json({ success: false, error: 'Account not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, account });
  } catch (error) {
    console.error('Error fetching account profile:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch account details' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { action, name, username, email, currentPassword, newPassword, confirmPassword } = body;

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser || !dbUser.isActive) {
      return NextResponse.json({ success: false, error: 'Account not found or inactive.' }, { status: 404 });
    }

    if (action === 'change_password') {
      if (!newPassword || !confirmPassword || (dbUser.passwordHash && !currentPassword)) {
        return NextResponse.json(
          { success: false, error: 'Current password, new password, and confirmation are required.' },
          { status: 400 }
        );
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 8 characters long.' },
          { status: 400 }
        );
      }
      if (newPassword !== confirmPassword) {
        return NextResponse.json(
          { success: false, error: 'New password and confirmation do not match.' },
          { status: 400 }
        );
      }
      if (dbUser.passwordHash) {
        const valid = await comparePassword(currentPassword, dbUser.passwordHash);
        if (!valid) {
          return NextResponse.json(
            { success: false, error: 'Current password is incorrect.' },
            { status: 401 }
          );
        }
      }

      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      await recordAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: dbUser.passwordHash ? 'PASSWORD_CHANGED' : 'PASSWORD_SET',
        entityType: 'User',
        entityId: user.id,
        ipAddress: getClientIp(request),
      });

      return NextResponse.json({ success: true, message: 'Password updated successfully.' });
    }

    // Update Account Details (name, username, email)
    const updateData: Record<string, any> = {};

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (cleanName.length < 2) {
        return NextResponse.json(
          { success: false, error: 'Full name must be at least 2 characters.' },
          { status: 400 }
        );
      }
      updateData.name = cleanName;
    }

    if (username !== undefined) {
      const cleanUsername = String(username).trim().toLowerCase();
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
      const existingUsername = await prisma.user.findFirst({
        where: { username: cleanUsername, id: { not: user.id } },
      });
      if (existingUsername) {
        return NextResponse.json(
          { success: false, error: 'This username is already taken by another user.' },
          { status: 409 }
        );
      }
      updateData.username = cleanUsername;
    }

    if (email !== undefined) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 });
      }
      const existingEmail = await prisma.user.findFirst({
        where: { email: cleanEmail, id: { not: user.id } },
      });
      if (existingEmail) {
        return NextResponse.json(
          { success: false, error: 'This email address is already registered to another user.' },
          { status: 409 }
        );
      }
      updateData.email = cleanEmail;
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const saved = await tx.user.update({
        where: { id: user.id },
        data: updateData,
      });

      if (saved.studentId && (updateData.name || updateData.email)) {
        await tx.student.update({
          where: { id: saved.studentId },
          data: {
            ...(updateData.name ? { fullName: updateData.name } : {}),
            ...(updateData.email ? { email: updateData.email } : {}),
          },
        });
      }

      await tx.profile.upsert({
        where: { userId: saved.id },
        update: {
          fullName: saved.name,
          email: saved.email,
        },
        create: {
          userId: saved.id,
          fullName: saved.name,
          email: saved.email,
          phone: saved.phone || null,
          role: saved.role,
          isActive: saved.isActive,
        },
      });

      return saved;
    });

    const refreshedSession = {
      id: updatedUser.id,
      name: updatedUser.name,
      username: updatedUser.username || undefined,
      email: updatedUser.email,
      role: updatedUser.role as any,
      phone: updatedUser.phone || undefined,
      studentId: updatedUser.studentId || undefined,
      avatar: updatedUser.avatar || undefined,
    };

    const token = signToken(refreshedSession, true);
    const response = NextResponse.json({
      success: true,
      message: 'Account details updated cleanly.',
      account: {
        id: updatedUser.id,
        name: updatedUser.name,
        username: updatedUser.username,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
      },
    });
    setSessionCookie(response.cookies, token, true);
    return response;
  } catch (error) {
    console.error('Error updating account profile:', error);
    return NextResponse.json({ success: false, error: 'Failed to update account details' }, { status: 500 });
  }
}
