import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isAdminRole, requireAdmin, requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const isAdmin = isAdminRole(user.role);
    const whereClause = isAdmin
      ? {}
      : { type: { in: ['NOTICE', 'ANNOUNCEMENT'] } };

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.notification.count({
        where: { ...whereClause, isRead: false },
      }),
    ]);

    const sanitized = notifications.map((n) => ({
      ...n,
      link: !isAdmin
        ? n.type === 'NOTICE'
          ? '/student?tab=notices'
          : '/student?tab=overview'
        : n.link === '/payments'
        ? '/fees'
        : n.link,
    }));

    return NextResponse.json({
      success: true,
      unreadCount,
      notifications: sanitized,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const { id } = body || {};

    if (id) {
      await prisma.notification.updateMany({
        where: { id },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.updateMany({
        where: { isRead: false },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ success: true, message: 'Notifications updated' });
  } catch (error) {
    console.error('Error updating notifications:', error);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
