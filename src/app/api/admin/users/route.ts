import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword, requireAdmin, validateIndianPhone } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user: currentUser, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const primaryAdminEmail = (process.env.ADMIN_EMAIL || 'maheshholkunde@gmail.com')
      .toLowerCase()
      .trim();

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        isActive: true,
        emailVerified: true,
        phoneVerified: true,
        authProvider: true,
        lastLogin: true,
        createdAt: true,
        student: {
          select: {
            id: true,
            studentId: true,
            room: { select: { roomNumber: true } },
            bed: { select: { bedNumber: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = users.map((u) => ({
      ...u,
      isProtected:
        u.id === currentUser.id || u.email.toLowerCase().trim() === primaryAdminEmail,
    }));

    return NextResponse.json({ success: true, users: formatted, currentUserId: currentUser.id });
  } catch (err: any) {
    console.error('Error fetching users:', err);
    return NextResponse.json({ success: false, error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user: currentUser, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { name, email, phone, password, role = 'ADMIN' } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const trimmedPhone = phone ? String(phone).trim() : '';
    const phoneCheck = trimmedPhone ? validateIndianPhone(trimmedPhone) : null;
    const finalPhone = trimmedPhone
      ? phoneCheck?.isValid
        ? phoneCheck.display
        : trimmedPhone
      : null;

    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'A user account with this email already exists.' },
        { status: 400 }
      );
    }

    if (finalPhone) {
      const existingPhone = await prisma.user.findFirst({
        where: {
          OR: [
            { phone: finalPhone },
            ...(phoneCheck?.isValid ? [{ phone: phoneCheck.normalized }] : []),
          ],
        },
      });
      if (existingPhone) {
        return NextResponse.json(
          { success: false, error: 'A user account with this phone number already exists.' },
          { status: 400 }
        );
      }
    }

    const baseUsername = cleanEmail.split('@')[0];
    const existingUsername = await prisma.user.findUnique({ where: { username: baseUsername } });
    const uniqueUsername = existingUsername
      ? `${baseUsername}_${Date.now().toString().slice(-4)}`
      : baseUsername;

    const passwordHash = await hashPassword(password);
    const allowedRole = role === 'ADMIN' || role === 'WARDEN' ? role : 'STUDENT';

    const newUser = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: name.trim(),
          email: cleanEmail,
          username: uniqueUsername,
          phone: finalPhone,
          passwordHash,
          role: allowedRole,
          emailVerified: new Date(),
          phoneVerified: finalPhone ? new Date() : null,
          authProvider: 'credentials',
          isActive: true,
        },
      });

      await tx.profile.create({
        data: {
          userId: created.id,
          fullName: created.name,
          email: created.email,
          phone: created.phone || null,
          role: created.role,
          isActive: true,
        },
      });

      return created;
    });

    await recordAuditLog({
      actorId: currentUser.id,
      actorEmail: currentUser.email,
      actorRole: currentUser.role,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: newUser.id,
      details: `Created user ${newUser.email} with role ${newUser.role}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: `User ${newUser.name} created successfully with role ${newUser.role}.`,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (err: any) {
    console.error('Error creating user:', err);
    return NextResponse.json({ success: false, error: 'Failed to create user' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { user: currentUser, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { userId, action, newPassword, role } = await request.json();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID is required.' }, { status: 400 });
    }

    if (userId === currentUser.id && (action === 'toggle_status' || action === 'deactivate' || action === 'change_role')) {
      return NextResponse.json(
        { success: false, error: 'You cannot deactivate or demote your own administrative account.' },
        { status: 400 }
      );
    }

    if (action === 'change_role') {
      if (currentUser.role !== 'ADMIN') {
        return NextResponse.json(
          { success: false, error: 'Only a full Administrator can change user roles.' },
          { status: 403 }
        );
      }
      if (!['ADMIN', 'WARDEN', 'STUDENT'].includes(role)) {
        return NextResponse.json({ success: false, error: 'Invalid role specified.' }, { status: 400 });
      }
      const targetUser = await prisma.user.findUnique({ where: { id: userId } });
      if (!targetUser) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.user.update({
          where: { id: userId },
          data: { role },
        });
        await tx.profile.upsert({
          where: { userId },
          update: { role },
          create: {
            userId,
            fullName: u.name,
            email: u.email,
            phone: u.phone || null,
            role,
            isActive: u.isActive,
          },
        });
        return u;
      });

      await recordAuditLog({
        actorId: currentUser.id,
        actorEmail: currentUser.email,
        actorRole: currentUser.role,
        action: 'ROLE_CHANGED',
        entityType: 'User',
        entityId: userId,
        details: `Changed role of ${targetUser.email} from ${targetUser.role} to ${role}`,
        ipAddress: getClientIp(request),
      });

      return NextResponse.json({
        success: true,
        message: `Role updated to ${updated.role} for ${updated.name}.`,
        role: updated.role,
      });
    }

    if (action === 'toggle_status') {
      const targetUser = await prisma.user.findUnique({ where: { id: userId } });
      if (!targetUser) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });

      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.user.update({
          where: { id: userId },
          data: { isActive: !targetUser.isActive },
        });
        await tx.profile.updateMany({
          where: { userId },
          data: { isActive: u.isActive },
        });
        return u;
      });

      await recordAuditLog({
        actorId: currentUser.id,
        actorEmail: currentUser.email,
        actorRole: currentUser.role,
        action: 'USER_STATUS_TOGGLED',
        entityType: 'User',
        entityId: userId,
        details: `Set ${targetUser.email} isActive=${updated.isActive}`,
        ipAddress: getClientIp(request),
      });

      return NextResponse.json({
        success: true,
        message: `Account has been ${updated.isActive ? 'activated' : 'deactivated'}.`,
        isActive: updated.isActive,
      });
    }

    if (action === 'reset_password') {
      if (!newPassword || newPassword.length < 8) {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 8 characters long.' },
          { status: 400 }
        );
      }

      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      });

      await recordAuditLog({
        actorId: currentUser.id,
        actorEmail: currentUser.email,
        actorRole: currentUser.role,
        action: 'PASSWORD_RESET_BY_ADMIN',
        entityType: 'User',
        entityId: userId,
        details: 'Admin reset account password',
        ipAddress: getClientIp(request),
      });

      return NextResponse.json({
        success: true,
        message: 'Password has been updated successfully for this user.',
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    console.error('Error updating user:', err);
    return NextResponse.json({ success: false, error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { user: currentUser, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const url = new URL(request.url);
    const queryUserId = url.searchParams.get('userId') || '';
    const queryUserIds = url.searchParams.get('userIds') || '';
    const body = await request.json().catch(() => ({}));

    const requestedIds = Array.from(
      new Set(
        [
          ...(Array.isArray(body?.userIds) ? body.userIds : []),
          ...(queryUserIds ? queryUserIds.split(',') : []),
          ...(body?.userId ? [body.userId] : []),
          ...(queryUserId ? [queryUserId] : []),
        ]
          .map((id) => String(id).trim())
          .filter(Boolean)
      )
    );

    if (requestedIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Select at least one user or warden account to remove.' },
        { status: 400 }
      );
    }

    if (requestedIds.includes(currentUser.id)) {
      return NextResponse.json(
        { success: false, error: 'You cannot remove your own currently signed-in account.' },
        { status: 400 }
      );
    }

    const targets = await prisma.user.findMany({
      where: { id: { in: requestedIds } },
      include: { student: true },
    });

    if (targets.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Selected user or warden accounts were not found.' },
        { status: 404 }
      );
    }

    const primaryAdminEmail = (process.env.ADMIN_EMAIL || 'maheshholkunde@gmail.com')
      .toLowerCase()
      .trim();

    if (targets.some((t) => t.email.toLowerCase().trim() === primaryAdminEmail)) {
      return NextResponse.json(
        { success: false, error: 'The primary hostel administrator account cannot be removed.' },
        { status: 400 }
      );
    }

    if (
      targets.some((t) => t.role === 'ADMIN' || t.role === 'WARDEN') &&
      currentUser.role !== 'ADMIN'
    ) {
      return NextResponse.json(
        { success: false, error: 'Only a full Administrator can remove Warden or Admin accounts.' },
        { status: 403 }
      );
    }

    await prisma.$transaction(async (tx) => {
      for (const targetUser of targets) {
        if (targetUser.student) {
          if (targetUser.student.bedId) {
            await tx.bed.update({
              where: { id: targetUser.student.bedId },
              data: { isOccupied: false },
            });
          }
          await tx.bedAssignment.updateMany({
            where: { studentId: targetUser.student.id, isActive: true },
            data: { isActive: false, releasedAt: new Date() },
          });
          await tx.student.delete({
            where: { id: targetUser.student.id },
          });
        }
      }

      const targetIds = targets.map((t) => t.id);
      await tx.profile.deleteMany({
        where: { userId: { in: targetIds } },
      });

      await tx.user.deleteMany({
        where: { id: { in: targetIds } },
      });
    });

    for (const targetUser of targets) {
      await recordAuditLog({
        actorId: currentUser.id,
        actorEmail: currentUser.email,
        actorRole: currentUser.role,
        action: 'USER_DELETED',
        entityType: 'User',
        entityId: targetUser.id,
        details: `Removed ${targetUser.role} account: ${targetUser.name} (${targetUser.email})`,
        ipAddress: getClientIp(request),
      }).catch(() => {});
    }

    const message =
      targets.length === 1
        ? `${targets[0].role === 'WARDEN' ? 'Warden' : 'User'} "${targets[0].name}" has been removed.`
        : `Removed ${targets.length} selected user/warden accounts successfully.`;

    return NextResponse.json({
      success: true,
      deletedCount: targets.length,
      deletedIds: targets.map((t) => t.id),
      message,
    });
  } catch (err: any) {
    console.error('Error deleting user:', err);
    return NextResponse.json({ success: false, error: 'Failed to remove user account.' }, { status: 500 });
  }
}
