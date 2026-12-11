import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isAdminRole, requireAdmin, requireAuth } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const priority = searchParams.get('priority');

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (category && category !== 'ALL') where.category = category;
    if (priority && priority !== 'ALL') where.priority = priority;

    if (!isAdminRole(user.role)) {
      if (!user.studentId) {
        return NextResponse.json({
          success: true,
          complaints: [],
          counts: { open: 0, inProgress: 0, resolved: 0 },
        });
      }
      where.studentId = user.studentId;
    }

    const baseScope = !isAdminRole(user.role) && user.studentId ? { studentId: user.studentId } : {};

    const [complaints, openCount, inProgressCount, resolvedCount] = await Promise.all([
      prisma.complaint.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              studentId: true,
            },
          },
          history: {
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
      prisma.complaint.count({ where: { ...baseScope, status: 'OPEN' } }),
      prisma.complaint.count({ where: { ...baseScope, status: 'IN_PROGRESS' } }),
      prisma.complaint.count({ where: { ...baseScope, status: 'RESOLVED' } }),
    ]);

    const formatted = complaints.map((c) => ({
      id: c.id,
      studentId: c.studentId,
      studentName: c.studentName,
      roomNumber: c.roomNumber,
      title: c.title,
      description: c.description,
      category: c.category,
      priority: c.priority,
      status: c.status,
      resolutionNotes: c.resolutionNotes,
      createdAt: c.createdAt.toISOString(),
      resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
      history: (c.history || []).map((h) => ({
        id: h.id,
        status: h.status,
        note: h.note,
        changedBy: h.changedBy,
        createdAt: h.createdAt.toISOString(),
      })),
    }));

    return NextResponse.json({
      success: true,
      complaints: formatted,
      counts: {
        open: openCount,
        inProgress: inProgressCount,
        resolved: resolvedCount,
      },
    });
  } catch (error) {
    console.error('Error fetching complaints:', error);
    return NextResponse.json({ error: 'Failed to fetch complaints' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    let { studentName, roomNumber, title, description, category, priority, studentId } = body;

    // Resolve student details from authenticated user (prevent student spoofing)
    const isAdmin = isAdminRole(user.role);
    const lookupStudentId = isAdmin ? studentId : user.studentId;
    if (lookupStudentId) {
      const student = await prisma.student.findUnique({
        where: { id: lookupStudentId },
        include: { room: true },
      });
      if (student) {
        studentId = student.id;
        studentName = isAdmin && studentName ? studentName : student.fullName;
        roomNumber = isAdmin && roomNumber ? roomNumber : student.room?.roomNumber || 'Awaiting Room';
      }
    } else if (!isAdmin) {
      studentId = null;
      studentName = user.name;
      roomNumber = 'Awaiting Room';
    }

    if (!studentName) studentName = user.name || 'Hostel Resident';
    if (!roomNumber) roomNumber = 'General';

    if (!title || !description) {
      return NextResponse.json(
        { error: 'Complaint title and description are required' },
        { status: 400 }
      );
    }

    const complaint = await prisma.$transaction(async (tx) => {
      const created = await tx.complaint.create({
        data: {
          studentId: studentId || null,
          studentName: String(studentName).trim(),
          roomNumber: String(roomNumber).trim(),
          title: String(title).trim(),
          description: String(description).trim(),
          category: category || 'OTHER',
          priority: priority || 'MEDIUM',
          status: 'OPEN',
        },
      });

      await tx.complaintHistory.create({
        data: {
          complaintId: created.id,
          status: 'OPEN',
          note: 'Complaint submitted',
          changedBy: created.studentName,
        },
      });

      return created;
    });

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'COMPLAINT_CREATED',
      entityType: 'Complaint',
      entityId: complaint.id,
      details: `Logged complaint "${complaint.title}" (${complaint.category}/${complaint.priority})`,
      ipAddress: getClientIp(request),
    });

    await prisma.notification.create({
      data: {
        title: 'New Complaint Logged',
        message: `${complaint.studentName} (Room ${complaint.roomNumber}) logged complaint: "${complaint.title}".`,
        type: 'COMPLAINT_CREATED',
        link: '/complaints',
      },
    });

    return NextResponse.json({ success: true, complaint });
  } catch (error) {
    console.error('Error creating complaint:', error);
    return NextResponse.json({ error: 'Failed to lodge complaint' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, status, resolutionNotes } = body;

    if (!id || !status) {
      return NextResponse.json({ error: 'Complaint ID and status are required' }, { status: 400 });
    }

    const existing = await prisma.complaint.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.complaintHistory.create({
        data: {
          complaintId: id,
          status,
          note: resolutionNotes?.trim() || `Status changed from ${existing.status} to ${status}`,
          changedBy: currentAdmin.name || 'Admin',
        },
      });

      return tx.complaint.update({
        where: { id },
        data: {
          status,
          resolutionNotes: resolutionNotes !== undefined ? resolutionNotes : existing.resolutionNotes,
          resolvedAt: status === 'RESOLVED' ? new Date() : null,
        },
        include: {
          history: { orderBy: { createdAt: 'asc' } },
        },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'COMPLAINT_UPDATED',
      entityType: 'Complaint',
      entityId: id,
      details: `Updated complaint status from ${existing.status} to ${status}`,
      ipAddress: getClientIp(request),
    });

    if (status === 'RESOLVED') {
      await prisma.notification.create({
        data: {
          title: 'Complaint Resolved',
          message: `Room ${updated.roomNumber} - "${updated.title}" marked as resolved.`,
          type: 'COMPLAINT_RESOLVED',
          link: '/complaints',
        },
      });
    }

    return NextResponse.json({ success: true, complaint: updated });
  } catch (error) {
    console.error('Error updating complaint:', error);
    return NextResponse.json({ error: 'Failed to update complaint' }, { status: 500 });
  }
}
