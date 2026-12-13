import { json } from '@sveltejs/kit';
import { uploadToCmsPublic } from '#lib/server/services/storage.service';
import { CMS_STAFF_ROLES } from '#lib/server/supabase';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.supabase || !locals.user) {
    return json({ error: 'Sesi autentikasi diperlukan untuk mengunggah berkas.' }, { status: 401 });
  }

  const role = locals.profile?.role;
  if (!role || !CMS_STAFF_ROLES.includes(role)) {
    return json({ error: 'Hanya Editor atau Admin yang diizinkan mengunggah media CMS.' }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const folder = String(formData.get('folder') ?? 'general');
  const altText = String(formData.get('alt_text') ?? '');

  if (!(file instanceof File) || file.size === 0) {
    return json({ error: 'Pilih berkas yang valid sebelum mengunggah.' }, { status: 400 });
  }

  const result = await uploadToCmsPublic(locals.supabase, file, folder, locals.user.id, altText);
  if (result.error || !result.data) {
    return json({ error: result.error ?? 'Unggah berkas gagal.' }, { status: 400 });
  }

  return json({ data: result.data }, { status: 201 });
};
