import { createHash } from 'node:crypto';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
  const regNo = params.number.trim().toUpperCase();
  if (!locals.supabase || !regNo) {
    return { regNo, card: null };
  }

  // Match by SHA-256 hash so the public projection table never exposes plaintext registration numbers.
  const regNoHash = createHash('sha256').update(regNo, 'utf8').digest('hex');

  const { data, error } = await locals.supabase
    .from('registration_qr_cards')
    .select('masked_name, wave_name, academic_year, track, status, submitted_at, verified_at')
    .eq('reg_no_hash', regNoHash)
    .maybeSingle();

  if (error || !data) {
    return { regNo, card: null };
  }

  return {
    regNo,
    card: {
      registration_number: regNo,
      ...data
    }
  };
};
