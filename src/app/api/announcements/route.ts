import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const formatted = announcements.map((a) => ({
      id: a.id,
      title: a.title,
      content: a.content,
      category: a.category,
      priority: a.priority,
      isActive: a.isActive,
      postedBy: a.postedBy,
      createdAt: a.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, announcements: formatted });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    return NextResponse.json({ error: 'Failed to fetch announcements' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { title, content, category, priority, postedBy } = body;

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        category: category || 'GENERAL',
        priority: priority || 'NORMAL',
        postedBy: postedBy?.trim() || user.name || 'Chief Warden',
        isActive: true,
      },
    });

    await prisma.notification.create({
      data: {
        title: 'New Announcement',
        message: `${announcement.title}`,
        type: 'ANNOUNCEMENT',
        link: '/announcements',
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_CREATED',
      entityType: 'Announcement',
      entityId: announcement.id,
      details: `Posted announcement: ${announcement.title}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, announcement });
  } catch (error) {
    console.error('Error creating announcement:', error);
    return NextResponse.json({ error: 'Failed to post announcement' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, title, content, category, priority, isActive, postedBy } = body;

    if (!id) {
      return NextResponse.json({ error: 'Announcement ID is required' }, { status: 400 });
    }

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Announcement not found' }, { status: 404 });
    }

    if (title !== undefined && !String(title).trim()) {
      return NextResponse.json({ error: 'Announcement title cannot be empty' }, { status: 400 });
    }
    if (content !== undefined && !String(content).trim()) {
      return NextResponse.json({ error: 'Announcement content cannot be empty' }, { status: 400 });
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        title: title !== undefined ? String(title).trim() : existing.title,
        content: content !== undefined ? String(content).trim() : existing.content,
        category: category || existing.category,
        priority: priority || existing.priority,
        isActive: typeof isActive === 'boolean' ? isActive : existing.isActive,
        postedBy: postedBy !== undefined ? String(postedBy).trim() || existing.postedBy : existing.postedBy,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_UPDATED',
      entityType: 'Announcement',
      entityId: updated.id,
      details: `Updated announcement: ${updated.title}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, announcement: updated });
  } catch (error) {
    console.error('Error updating announcement:', error);
    return NextResponse.json({ error: 'Failed to update announcement' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Announcement ID is required' }, { status: 400 });
    }

    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Announcement not found' }, { status: 404 });
    }

    await prisma.announcement.delete({
      where: { id },
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ANNOUNCEMENT_DELETED',
      entityType: 'Announcement',
      entityId: id,
      details: `Deleted announcement: ${existing.title}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    return NextResponse.json({ error: 'Failed to delete announcement' }, { status: 500 });
  }
}
