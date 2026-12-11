import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getClientIp, recordAuditLog } from '@/lib/audit';
import { saveProfilePhotoFile } from '@/lib/uploadPhoto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const { user: currentAdmin, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = params;
    const student = await prisma.student.findUnique({ where: { id } });

    if (!student) {
      return NextResponse.json({ success: false, error: 'Student not found' }, { status: 404 });
    }

    const formData = await request.formData();
    const file = (formData.get('photo') || formData.get('file')) as File | null;
    const saved = await saveProfilePhotoFile(file);

    if ('error' in saved) {
      return NextResponse.json({ success: false, error: saved.error }, { status: saved.status });
    }

    await prisma.$transaction(async (tx) => {
      await tx.student.update({
        where: { id },
        data: { profilePhoto: saved.photoUrl },
      });

      await tx.user.updateMany({
        where: { studentId: id },
        data: { avatar: saved.photoUrl },
      });
    });

    await recordAuditLog({
      actorId: currentAdmin.id,
      actorEmail: currentAdmin.email,
      actorRole: currentAdmin.role,
      action: 'STUDENT_PHOTO_UPDATED',
      entityType: 'Student',
      entityId: id,
      details: `Updated profile photo for ${student.fullName} (${student.studentId})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      success: true,
      message: 'Student profile photo updated successfully.',
      profilePhoto: saved.photoUrl,
      photoUrl: saved.photoUrl,
    });
  } catch (error) {
    console.error('Error uploading student photo:', error);
    return NextResponse.json({ success: false, error: 'Failed to upload student photo' }, { status: 500 });
  }
}
