import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser, isAdminRole, requireAdmin, requireAuth } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

function parseEndOfDay(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    parsed.setUTCHours(23, 59, 59, 999);
  }
  return parsed;
}

export async function GET(request: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === 'true';
    const isAdmin = isAdminRole(user.role);

    if (includeAll && isAdmin) {
      const notices = await prisma.hostelNotice.findMany({
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      });
      return NextResponse.json({ success: true, notices, isAdmin: true });
    }

    const now = new Date();
    const notices = await prisma.hostelNotice.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ success: true, notices, isAdmin });
  } catch (error: any) {
    console.error('Error fetching notices:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch notices' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { title, description, category, priority, publishedAt, expiresAt, attachmentUrl, isActive } = body;

    if (!title || !description) {
      return NextResponse.json(
        { success: false, error: 'Notice title and description are required.' },
        { status: 400 }
      );
    }

    const notice = await prisma.hostelNotice.create({
      data: {
        title: String(title).trim(),
        description: String(description).trim(),
        category: category || 'GENERAL',
        priority: priority || 'NORMAL',
        publishedAt: publishedAt ? new Date(publishedAt) : new Date(),
        expiresAt: parseEndOfDay(expiresAt),
        attachmentUrl: attachmentUrl || null,
        isActive: typeof isActive === 'boolean' ? isActive : true,
        createdBy: user.name || 'Mahesh (Chief Warden)',
      },
    });

    try {
      await prisma.notification.create({
        data: {
          title: `📢 New Notice: ${notice.title}`,
          message: notice.description.slice(0, 120) + (notice.description.length > 120 ? '...' : ''),
          type: 'ANNOUNCEMENT',
          link: '/student?tab=notices',
        },
      });
    } catch {}

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'NOTICE_CREATED',
      entityType: 'HostelNotice',
      entityId: notice.id,
      details: `Published notice: ${notice.title}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: 'Notice successfully published.',
      notice,
    });
  } catch (error: any) {
    console.error('Error creating notice:', error);
    return NextResponse.json({ success: false, error: 'Failed to create notice' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, title, description, category, priority, publishedAt, expiresAt, attachmentUrl, isActive } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Notice ID is required.' }, { status: 400 });
    }

    const existing = await prisma.hostelNotice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Notice not found.' }, { status: 404 });
    }

    const updated = await prisma.hostelNotice.update({
      where: { id },
      data: {
        title: title !== undefined ? String(title).trim() : existing.title,
        description: description !== undefined ? String(description).trim() : existing.description,
        category: category || existing.category,
        priority: priority || existing.priority,
        publishedAt: publishedAt ? new Date(publishedAt) : existing.publishedAt,
        expiresAt: expiresAt !== undefined ? parseEndOfDay(expiresAt) : existing.expiresAt,
        attachmentUrl: attachmentUrl !== undefined ? attachmentUrl : existing.attachmentUrl,
        isActive: typeof isActive === 'boolean' ? isActive : existing.isActive,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'NOTICE_UPDATED',
      entityType: 'HostelNotice',
      entityId: updated.id,
      details: `Updated notice: ${updated.title}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: 'Notice successfully updated.',
      notice: updated,
    });
  } catch (error: any) {
    console.error('Error updating notice:', error);
    return NextResponse.json({ success: false, error: 'Failed to update notice' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Notice ID is required.' }, { status: 400 });
    }

    const existing = await prisma.hostelNotice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Notice not found.' }, { status: 404 });
    }

    await prisma.hostelNotice.delete({ where: { id } });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'NOTICE_DELETED',
      entityType: 'HostelNotice',
      entityId: id,
      details: `Deleted notice: ${existing.title}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: 'Notice successfully deleted.',
    });
  } catch (error: any) {
    console.error('Error deleting notice:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete notice' }, { status: 500 });
  }
}
