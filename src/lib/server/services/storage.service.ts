import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '#lib/types/database.types';

export const CMS_PUBLIC_BUCKET = 'cms-public';
export const MAX_CMS_FILE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_CMS_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml'
]);

export const ALLOWED_CMS_MIME_TYPES = new Set([
  ...ALLOWED_CMS_IMAGE_TYPES,
  'application/pdf'
]);

export interface UploadResult {
  publicUrl: string;
  storagePath: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'file';
}

export async function uploadToCmsPublic(
  supabase: SupabaseClient<Database>,
  file: File,
  folder: string,
  uploadedBy: string | null,
  altText?: string
): Promise<{ data?: UploadResult; error?: string }> {
  if (!ALLOWED_CMS_MIME_TYPES.has(file.type)) {
    return { error: 'Format file tidak didukung. Gunakan JPG, PNG, WebP, SVG, atau PDF.' };
  }

  if (file.size <= 0 || file.size > MAX_CMS_FILE_BYTES) {
    return { error: 'Ukuran berkas melebihi batas maksimal 5 MB.' };
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '') || 'general';
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${safeFolder}/${Date.now()}-${safeName}`;
  const buffer = new Uint8Array(await file.arrayBuffer());

  // Timestamped storage paths are immutable, so browser and CDN caches can hold them for one year.
  const { error: uploadError } = await supabase.storage
    .from(CMS_PUBLIC_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type,
      cacheControl: '31536000',
      upsert: false
    });

  if (uploadError) {
    return { error: `Unggah gagal: ${uploadError.message}` };
  }

  const { data: urlData } = supabase.storage.from(CMS_PUBLIC_BUCKET).getPublicUrl(storagePath);
  const publicUrl = urlData.publicUrl;

  await supabase.from('media_assets').insert({
    file_name: file.name,
    storage_path: storagePath,
    public_url: publicUrl,
    mime_type: file.type,
    file_size: file.size,
    alt_text: altText?.trim() || null,
    uploaded_by: uploadedBy
  });

  return {
    data: {
      publicUrl,
      storagePath,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type
    }
  };
}

export async function deleteFromCmsPublic(
  supabase: SupabaseClient<Database>,
  storagePath: string
): Promise<{ error?: string }> {
  const { error: storageError } = await supabase.storage
    .from(CMS_PUBLIC_BUCKET)
    .remove([storagePath]);

  if (storageError) {
    return { error: storageError.message };
  }

  await supabase.from('media_assets').delete().eq('storage_path', storagePath);
  return {};
}
