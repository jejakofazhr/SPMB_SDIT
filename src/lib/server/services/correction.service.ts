import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { CORRECTION_FIELDS, correctionFieldValid, correctionValues, spmbSubmitRequirementsSchema } from '#lib/schemas/spmb.schema';
import type { Database } from '#lib/types/database.types';
import { cleanupSpmbVersions } from '#lib/server/services/private-storage.service';
import { sendCorrectionEmail } from '#lib/server/services/mail.service';

type Client = SupabaseClient<Database>;

export async function getCorrection(client: Client, registrationId: string) {
  const { data, error } = await client.from('spmb_corrections').select('*')
    .eq('registration_id', registrationId).order('version', { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error('Gagal memuat informasi koreksi.');
  return { version: data?.version ?? 0, round: data?.closed_at ? null : data };
}

const note = z.string().trim().min(3).max(600);
const field = z.string().refine(k => Object.hasOwn(CORRECTION_FIELDS, k));
const student = z.strictObject({ changes: z.record(field, z.string().trim()) });
const schemas = {
  open: z.strictObject({
    fields: z.array(field), documents: z.record(z.string(), z.string().trim().min(3).max(400)), note
  }),
  cancel: z.strictObject({ reason: note, confirmed: z.literal(true) }),
  save: student,
  submit: student
};

export async function applyCorrection(
  client: Client, registrationId: string, action: keyof typeof schemas, version: number, payload: unknown
): Promise<{ version?: number; error?: string; mailNote?: string }> {
  const parsed = schemas[action].safeParse(payload);
  if (!parsed.success || !Number.isSafeInteger(version) || version < 0) {
    return { error: 'Periksa pilihan, catatan, dan isian koreksi.' };
  }
  const { round, version: current } = await getCorrection(client, registrationId);
  if (current !== version) return { error: 'Koreksi sudah berubah. Muat ulang halaman.' };
  const { data: registration } = await client.from('registrations').select('*').eq('id', registrationId).maybeSingle();
  if (!registration) return { error: 'Pendaftaran tidak ditemukan.' };

  const cleanup: string[] = [];
  if ('changes' in parsed.data) {
    if (!round) return { error: 'Tidak ada koreksi terbuka.' };
    const original = correctionValues(registration);
    const values = { ...original, ...round.changes, ...parsed.data.changes };
    for (const [key, value] of Object.entries(parsed.data.changes)) {
      if (!round.fields.includes(key)) return { error: 'Kolom tidak diminta.' };
      if (value !== original[key] && !correctionFieldValid(key, value)) {
        return { error: 'Periksa isian ' + CORRECTION_FIELDS[key] + '.' };
      }
    }
    if (action === 'submit') {
      const result = spmbSubmitRequirementsSchema.safeParse({
        wave_id: registration.wave_id, track: registration.track, father_nik: '', mother_nik: '', ...values
      });
      if (!result.success) return { error: result.error.issues[0].message };
      const { data, error } = await client.from('registration_documents').select('doc_type,storage_path')
        .eq('registration_id', registrationId);
      if (error) return { error: 'Gagal memeriksa dokumen.' };
      for (const doc of data) {
        if (Object.hasOwn(round.documents, doc.doc_type)) cleanup.push(doc.storage_path);
      }
    }
  } else if (action === 'cancel' && round) {
    cleanup.push(...Object.values(round.uploads).map(u => u.storage_path));
  }

  const { data, error } = await client.rpc('apply_spmb_correction', {
    reg_id: registrationId, action, expected_version: version, payload: parsed.data
  });
  if (error || !data) return { error: error?.code === 'P0001' ? error.message : 'Koreksi gagal. Periksa data dan coba lagi.' };
  await cleanupSpmbVersions(client, cleanup);
  if (action !== 'open' && action !== 'cancel') return { version: data };

  // Only the successful version transition sends a notice. Never include applicant data or staff notes.
  let mailNote = ' Email gagal dikirim.';
  try {
    const { data: profile } = await client.from('profiles').select('email').eq('id', registration.user_id).maybeSingle();
    if (profile?.email) {
      const result = await sendCorrectionEmail(profile.email, action, 'spmb-' + registrationId + '-' + data);
      if (result.sent) mailNote = ' Email terkirim.';
      else if (result.skipped) mailNote = ' Email belum dikonfigurasi.';
    }
  } catch {
    // The correction has committed even when directory lookup or delivery fails.
  }
  return { version: data, mailNote };
}
