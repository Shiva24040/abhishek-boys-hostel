import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type SavePhotoResult =
  | { ok: true; photoUrl: string }
  | { ok: false; error: string; status: number };

/**
 * Validates an uploaded profile image and persists it to public/uploads/profiles,
 * falling back to a base64 data URL if the filesystem is read-only (e.g. serverless).
 */
export async function saveProfilePhotoFile(file: File | null): Promise<SavePhotoResult> {
  if (!file || typeof file !== 'object' || !('arrayBuffer' in file)) {
    return { ok: false, error: 'Please choose an image file to upload.', status: 400 };
  }

  const fileType = file.type || 'image/jpeg';
  if (!ALLOWED_IMAGE_TYPES.includes(fileType)) {
    return {
      ok: false,
      error: 'Invalid image format. Only JPG, PNG, and WEBP images are supported.',
      status: 400,
    };
  }

  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, error: 'Image size must be less than 5MB.', status: 400 };
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

  try {
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'profiles');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, safeName), buffer);
    return { ok: true, photoUrl: `/uploads/profiles/${safeName}` };
  } catch {
    return { ok: true, photoUrl: `data:${fileType};base64,${buffer.toString('base64')}` };
  }
}
