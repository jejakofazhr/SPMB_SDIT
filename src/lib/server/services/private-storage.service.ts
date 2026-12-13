import type { SupabaseClient } from '@supabase/supabase-js';
import type { CorrectionUpload, Database, DocumentType, RegistrationDocument } from '#lib/types/database.types';

export const SPMB_PRIVATE_BUCKET = 'spmb-private';
export const MAX_SPMB_FILE_BYTES = 5 * 1024 * 1024;
export const SIGNED_URL_TTL_SECONDS = 300;

export const ALLOWED_SPMB_DOC_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf'
};

// DELETE policy rechecks references and year under lock, even after an ambiguous RPC failure.
export async function cleanupSpmbVersions(supabase: SupabaseClient<Database>, paths: string[]) {
  if (!paths.length) return;
  try {
    const result = await supabase.storage.from(SPMB_PRIVATE_BUCKET).remove(paths);
    if (result?.error) console.warn('Pembersihan berkas SPMB tertunda.');
  } catch {
    console.warn('Pembersihan berkas SPMB tertunda.');
  }
}

export async function uploadPrivateSpmbDocument(
  supabase: SupabaseClient<Database>,
  params: {
    userId: string;
    registrationId: string;
    docType: DocumentType;
    file: File;
    correctionVersion?: number;
  }
): Promise<{ data?: RegistrationDocument | CorrectionUpload; version?: number; error?: string }> {
  const { userId, registrationId, docType, file } = params;

  if (docType === 'pas_foto' && file.type === 'application/pdf') {
    return { error: 'Pas foto harus berupa JPG, PNG, atau WebP.' };
  }
  if (!ALLOWED_SPMB_DOC_MIMES.has(file.type)) {
    return { error: 'Format berkas harus JPG, PNG, WebP, atau PDF.' };
  }

  if (file.size <= 0 || file.size > MAX_SPMB_FILE_BYTES) {
    return { error: 'Ukuran berkas melebihi batas maksimal 5 MB.' };
  }

  const ext = MIME_TO_EXT[file.type] ?? 'bin';
  const version = params.correctionVersion;
  let roundId = '';
  let previousUpload: CorrectionUpload | undefined;
  if (version !== undefined) {
    const { data: round } = await supabase.from('spmb_corrections').select('id,documents,uploads')
      .eq('registration_id', registrationId).eq('version', version).is('closed_at', null).maybeSingle();
    if (!round || !Object.hasOwn(round.documents, docType)) {
      return { error: 'Koreksi sudah berubah atau berkas tidak diminta. Muat ulang halaman.' };
    }
    roundId = round.id + '/';
    previousUpload = round.uploads[docType];
  }
  const storagePath = `${userId}/${registrationId}/${roundId}${docType}-${crypto.randomUUID()}.${ext}`;
  const buffer = new Uint8Array(await file.arrayBuffer());

  const { data: existingDoc, error: readError } = roundId ? { data: null, error: null } : await supabase
    .from('registration_documents')
    .select('id, storage_path')
    .eq('registration_id', registrationId)
    .eq('doc_type', docType)
    .maybeSingle();

  if (readError) return { error: 'Gagal membaca berkas lama. Coba lagi.' };

  const { error: uploadError } = await supabase.storage
    .from(SPMB_PRIVATE_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false
    });

  if (uploadError) {
    return { error: `Gagal mengunggah berkas privat: ${uploadError.message}` };
  }

  const metadata = {
    file_name: file.name,
    storage_path: storagePath,
    mime_type: file.type,
    file_size: file.size
  };
  if (version !== undefined) {
    const { data, error } = await supabase.rpc('apply_spmb_correction', {
      reg_id: registrationId, action: 'save', expected_version: version,
      payload: { uploads: { [docType]: metadata } }
    });
    if (error || !data) {
      await cleanupSpmbVersions(supabase, [storagePath]);
      return { error: error?.message ?? 'Gagal menyimpan metadata berkas.' };
    }
    if (previousUpload) await cleanupSpmbVersions(supabase, [previousUpload.storage_path]);
    return { version: data, data: metadata };
  }
  const recordPayload = {
    ...metadata,
    registration_id: registrationId,
    doc_type: docType,
    status: 'pending_verification' as const,
    revision_note: null
  };

  const dbQuery = existingDoc
    ? supabase
        .from('registration_documents')
        .update(recordPayload)
        .eq('id', existingDoc.id)
        .eq('storage_path', existingDoc.storage_path)
        .select('*')
        .single()
    : supabase.from('registration_documents').insert(recordPayload).select('*').single();

  const { data: savedDoc, error: dbError } = await dbQuery;
  if (dbError || !savedDoc) {
    await cleanupSpmbVersions(supabase, [storagePath]);
    return { error: dbError?.message ?? 'Gagal menyimpan metadata berkas.' };
  }

  if (existingDoc) {
    await cleanupSpmbVersions(supabase, [existingDoc.storage_path]);
  }
  return { data: savedDoc };
}

export async function createPrivateDocumentSignedUrl(
  supabase: SupabaseClient<Database>,
  storagePath: string
): Promise<{ signedUrl?: string; error?: string }> {
  const { data, error } = await supabase.storage
    .from(SPMB_PRIVATE_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    return { error: error?.message ?? 'Gagal membuat tautan pratinjau sementara.' };
  }

  return { signedUrl: data.signedUrl };
}
