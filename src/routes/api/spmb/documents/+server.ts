import { json } from '@sveltejs/kit';
import {
  SPMB_PRIVATE_BUCKET,
  uploadPrivateSpmbDocument
} from '#lib/server/services/private-storage.service';
import { getActiveDraft } from '#lib/server/services/spmb.service';
import type { DocumentType } from '#lib/types/database.types';
import type { RequestHandler } from './$types';

const VALID_DOC_TYPES = new Set<DocumentType>([
  'kk',
  'akta_kelahiran',
  'pas_foto',
  'ijazah_skl',
  'rapor',
  'sertifikat_prestasi',
  'kip_pkh',
  'lainnya'
]);

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.supabase || !locals.user) {
    return json({ error: 'Sesi autentikasi diperlukan.' }, { status: 401 });
  }

  const formData = await request.formData();
  const registrationId = String(formData.get('registration_id') ?? '');
  const docTypeRaw = String(formData.get('doc_type') ?? '') as DocumentType;
  const file = formData.get('file');

  if (!registrationId || !VALID_DOC_TYPES.has(docTypeRaw)) {
    return json({ error: 'Jenis dokumen atau ID pendaftaran tidak valid.' }, { status: 400 });
  }

  if (!(file instanceof File) || file.size === 0) {
    return json({ error: 'Pilih berkas yang valid sebelum mengunggah.' }, { status: 400 });
  }

  const version = formData.has('correction_version') ? Number(formData.get('correction_version')) : undefined;
  if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) {
    return json({ error: 'Versi koreksi tidak valid.' }, { status: 400 });
  }
  if (version === undefined && !await getActiveDraft(locals.supabase, locals.user.id, registrationId)) {
    return json({ error: 'Draf tidak ditemukan atau sudah terkunci.' }, { status: 403 });
  }

  const result = await uploadPrivateSpmbDocument(locals.supabase, {
    userId: locals.user.id,
    registrationId,
    correctionVersion: version,
    docType: docTypeRaw,
    file
  });

  if (result.error || !result.data) {
    return json({ error: result.error ?? 'Unggah berkas gagal.' }, { status: 400 });
  }

  return json({ data: result.data, version: result.version }, { status: 201 });
};

export const DELETE: RequestHandler = async ({ request, locals }) => {
  if (!locals.supabase || !locals.user) {
    return json({ error: 'Sesi autentikasi diperlukan.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { documentId?: string };
  if (!body.documentId) {
    return json({ error: 'ID dokumen tidak valid.' }, { status: 400 });
  }

  const { data: doc } = await locals.supabase
    .from('registration_documents')
    .select('id, storage_path, registration_id')
    .eq('id', body.documentId)
    .maybeSingle();

  if (!doc) {
    return json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
  }

  const reg = await getActiveDraft(locals.supabase, locals.user.id, doc.registration_id);
  if (!reg) {
    return json({ error: 'Dokumen hanya dapat dihapus saat pendaftaran masih berstatus Draf.' }, { status: 403 });
  }

  const { data: deleted, error: deleteErr } = await locals.supabase
    .from('registration_documents')
    .delete()
    .eq('id', doc.id)
    .eq('storage_path', doc.storage_path)
    .select('id')
    .maybeSingle();

  if (deleteErr) {
    return json({ error: deleteErr.message }, { status: 500 });
  }
  if (!deleted) {
    return json({ error: 'Dokumen sudah berubah. Muat ulang halaman sebelum menghapus.' }, { status: 409 });
  }
  await locals.supabase.storage.from(SPMB_PRIVATE_BUCKET).remove([doc.storage_path]);
  return json({ ok: true });
};
