import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { saveProfilePhotoFile } from '@/lib/uploadPhoto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = (formData.get('photo') || formData.get('file')) as File | null;
    const saved = await saveProfilePhotoFile(file);

    if ('error' in saved) {
      return NextResponse.json({ success: false, error: saved.error }, { status: saved.status });
    }

    const photoUrl = saved.photoUrl;

    if (user.id.startsWith('demo-')) {
      return NextResponse.json({
        success: true,
        isDemoMode: true,
        message: 'Profile photo updated in demo session.',
        profilePhoto: photoUrl,
        photoUrl,
      });
    }

    const student = await prisma.student.findFirst({
      where: {
        OR: [
          ...(user.studentId ? [{ id: user.studentId }] : []),
          { email: user.email },
          ...(user.phone ? [{ phone: user.phone }] : []),
        ],
      },
    });

    if (student) {
      await prisma.student.update({
        where: { id: student.id },
        data: { profilePhoto: photoUrl },
      });
    }

    await prisma.user.updateMany({
      where: { id: user.id },
      data: { avatar: photoUrl },
    });

    return NextResponse.json({
      success: true,
      message: 'Profile photo updated successfully.',
      profilePhoto: photoUrl,
      photoUrl,
    });
  } catch (error: any) {
    console.error('Error uploading profile photo:', error);
    return NextResponse.json({ success: false, error: 'Failed to upload profile photo' }, { status: 500 });
  }
}
