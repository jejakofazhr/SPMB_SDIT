import { json } from '@sveltejs/kit';
import { createPrivateDocumentSignedUrl } from '#lib/server/services/private-storage.service';
import { SPMB_STAFF_ROLES } from '#lib/server/supabase';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, locals }) => {
  if (!locals.supabase || !locals.user) {
    return json({ error: 'Autentikasi diperlukan untuk mengakses dokumen privat.' }, { status: 401 });
  }

  const storagePath = url.searchParams.get('path')?.trim() ?? '';
  if (!storagePath || storagePath.includes('..')) {
    return json({ error: 'Path dokumen tidak valid.' }, { status: 400 });
  }

  const ownerSegment = storagePath.split('/')[0] ?? '';
  const role = locals.profile?.role;
  const isOwner = ownerSegment === locals.user.id;
  const isSpmbStaff = Boolean(role && SPMB_STAFF_ROLES.includes(role));

  if (!isOwner && !isSpmbStaff) {
    return json({ error: 'Anda tidak memiliki izin mengakses dokumen ini.' }, { status: 403 });
  }

  const result = await createPrivateDocumentSignedUrl(locals.supabase, storagePath);
  if (result.error || !result.signedUrl) {
    return json({ error: result.error ?? 'Gagal membuat tautan aman.' }, { status: 400 });
  }

  return json({ signedUrl: result.signedUrl, expiresInSeconds: 300 });
};
