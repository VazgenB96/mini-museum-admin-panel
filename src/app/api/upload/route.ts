import { NextResponse } from 'next/server';
import { deleteImage, uploadImage } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG, WebP, and GIF images are allowed' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Image size must be 5 MB or smaller' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const result = await uploadImage(buffer, file.type);

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Image upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json()) as { publicId?: string };
    const publicId = typeof body?.publicId === 'string' ? body.publicId : '';
    const deleted = await deleteImage(publicId);
    return NextResponse.json({ deleted });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete image';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
