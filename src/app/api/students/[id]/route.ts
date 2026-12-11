import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        room: true,
        bed: true,
        payments: {
          orderBy: [{ year: 'desc' }, { monthIndex: 'desc' }],
          include: { receipt: true },
        },
        receipts: {
          orderBy: { paymentDate: 'desc' },
        },
        complaints: {
          orderBy: { createdAt: 'desc' },
        },
        visitors: {
          orderBy: { visitDate: 'desc' },
        },
        documents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, student });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return NextResponse.json({ error: 'Failed to fetch student' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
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
      address,
      emergencyContact,
      status,
      monthlyFee,
      bedId,
      profilePhoto,
    } = body;

    const currentStudent = await prisma.student.findUnique({
      where: { id },
    });

    if (!currentStudent) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const updatePayload = {
      fullName: fullName?.trim() || undefined,
      phone: phone?.trim() || undefined,
      email: email !== undefined ? (email?.trim().toLowerCase() || null) : undefined,
      parentName: parentName?.trim() || undefined,
      parentPhone: parentPhone?.trim() || undefined,
      collegeName: collegeName?.trim() || undefined,
      course: course?.trim() || undefined,
      year: year || undefined,
      address: address?.trim() || undefined,
      emergencyContact: emergencyContact?.trim() || undefined,
      status: status || undefined,
      monthlyFee: monthlyFee ? parseFloat(monthlyFee) : undefined,
      ...(profilePhoto !== undefined ? { profilePhoto } : {}),
    };

    if (bedId && bedId !== currentStudent.bedId) {
      const outcome = await prisma.$transaction(async (tx) => {
        const newBed = await tx.bed.findUnique({ where: { id: bedId }, include: { room: true } });
        if (!newBed) return { error: 'New bed not found', status: 404 as const };
        if (newBed.isOccupied) return { error: 'Selected bed is already occupied', status: 400 as const };

        const claimed = await tx.bed.updateMany({
          where: { id: bedId, isOccupied: false },
          data: { isOccupied: true },
        });
        if (claimed.count === 0) {
          return { error: 'Selected bed was just assigned to another student.', status: 409 as const };
        }

        if (currentStudent.bedId) {
          await tx.bed.update({
            where: { id: currentStudent.bedId },
            data: { isOccupied: false },
          });
        }

        await tx.bedAssignment.updateMany({
          where: { studentId: id, isActive: true },
          data: { isActive: false, releasedAt: new Date() },
        });

        await tx.bedAssignment.create({
          data: {
            studentId: id,
            roomId: newBed.roomId,
            bedId: newBed.id,
            isActive: true,
            assignedBy: currentAdmin.name || 'Admin',
            notes: `Reassigned to Room ${newBed.room.roomNumber} - ${newBed.bedNumber}`,
          },
        });

        await tx.student.update({
          where: { id },
          data: {
            ...updatePayload,
            roomId: newBed.roomId,
            bedId: newBed.id,
          },
        });
        return { ok: true };
      });

      if ('error' in outcome) {
        return NextResponse.json({ error: outcome.error }, { status: outcome.status });
      }
    } else {
      await prisma.student.update({
        where: { id },
        data: updatePayload,
      });
    }

    // Sync linked user & profile safely
    try {
      await prisma.user.updateMany({
        where: { studentId: id },
        data: {
          ...(fullName?.trim() ? { name: fullName.trim() } : {}),
          ...(phone?.trim() ? { phone: phone.trim() } : {}),
          ...(email?.trim() ? { email: email.trim().toLowerCase() } : {}),
          ...(profilePhoto !== undefined ? { avatar: profilePhoto } : {}),
        },
      });
    } catch {}

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'STUDENT_UPDATED',
      entityType: 'Student',
      entityId: id,
      details: `Updated profile for ${currentStudent.fullName}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, message: 'Student profile updated successfully' });
  } catch (error) {
    console.error('Error updating student:', error);
    return NextResponse.json({ error: 'Failed to update student profile' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;

    const student = await prisma.student.findUnique({
      where: { id },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      if (student.bedId) {
        await tx.bed.update({
          where: { id: student.bedId },
          data: { isOccupied: false },
        });
      }
      await tx.bedAssignment.updateMany({
        where: { studentId: id, isActive: true },
        data: { isActive: false, releasedAt: new Date() },
      });
      await tx.user.updateMany({
        where: { studentId: id },
        data: { isActive: false },
      });
      await tx.student.delete({
        where: { id },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'STUDENT_DELETED',
      entityType: 'Student',
      entityId: id,
      details: `Deleted student ${student.fullName} (${student.studentId})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ success: true, message: 'Student removed successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    return NextResponse.json({ error: 'Failed to delete student' }, { status: 500 });
  }
}
