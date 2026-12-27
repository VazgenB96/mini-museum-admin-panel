import { v2 as cloudinary } from 'cloudinary';

let configured = false;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

function ensureConfigured(): void {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    api_key: process.env.CLOUDINARY_API_KEY!.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET!.trim(),
    secure: true,
  });
  configured = true;
}

export async function uploadImage(
  buffer: Buffer,
  mimeType: string
): Promise<{ url: string; publicId: string }> {
  const base64 = buffer.toString('base64');
  const dataUri = `data:${mimeType};base64,${base64}`;

  if (!isCloudinaryConfigured()) {
    return { url: dataUri, publicId: '' };
  }

  ensureConfigured();
  const folder = process.env.CLOUDINARY_FOLDER?.trim() || 'minimuseum-dev';

  const result = await cloudinary.uploader.upload(dataUri, {
    folder,
    resource_type: 'image',
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

export async function deleteImage(publicId: string): Promise<boolean> {
  const trimmed = publicId?.trim();
  if (!trimmed || !isCloudinaryConfigured()) {
    return false;
  }

  ensureConfigured();
  try {
    const res = await cloudinary.uploader.destroy(trimmed, {
      resource_type: 'image',
    });
    return res.result === 'ok' || res.result === 'not found';
  } catch {
    return false;
  }
}
