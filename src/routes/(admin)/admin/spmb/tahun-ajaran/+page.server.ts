import { error, fail } from '@sveltejs/kit';
import { registrationWaveSchema } from '#lib/schemas/spmb.schema';
import type { RegistrationWave } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return {
      archivedWaveIds: [] as string[],
      openWaveIds: [] as string[],
      waves: [] as RegistrationWave[],
      waveCounts: {} as Record<string, number>
    };
  }

  const [yearsRes, wavesRes, regsRes] = await Promise.all([
    locals.supabase.from('academic_years').select('id, is_active, archived_at'),
    locals.supabase.from('registration_waves').select('*').order('start_at', { ascending: true }),
    locals.supabase.rpc('spmb_wave_counts')
  ]);
  if (yearsRes.error || wavesRes.error || regsRes.error) {
    error(500, 'Gagal memuat gelombang pendaftaran.');
  }

  const waveCounts: Record<string, number> = {};
  const occupied = new Set<string>();
  for (const row of regsRes.data ?? []) {
    waveCounts[row.wave_id] = row.used;
    if (row.has_registrations) occupied.add(row.wave_id);
  }
  const occupiedYears = new Set(
    (wavesRes.data ?? []).filter((w) => occupied.has(w.id)).map((w) => w.academic_year_id)
  );
  const archivedYears = new Set((yearsRes.data ?? [])
    .filter((y) => y.archived_at || (!y.is_active && occupiedYears.has(y.id)))
    .map((y) => y.id));

  return {
    archivedWaveIds: (wavesRes.data ?? []).filter((wave) => archivedYears.has(wave.academic_year_id)).map((wave) => wave.id),
    openWaveIds: (regsRes.data ?? []).filter((row) => row.is_open).map((row) => row.wave_id),
    waves: wavesRes.data ?? [],
    waveCounts
  };
};

export const actions: Actions = {
  saveWave: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat mengatur gelombang SPMB.' });
    }

    const fd = await request.formData();
    const parsed = registrationWaveSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      name: String(fd.get('name') ?? ''),
      description: String(fd.get('description') ?? ''),
      start_at: String(fd.get('start_at') ?? ''),
      end_at: String(fd.get('end_at') ?? ''),
      quota: fd.get('quota') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, {
        error: parsed.error.issues[0]?.message ?? 'Periksa data gelombang pendaftaran.'
      });
    }

    const { start_at, end_at } = parsed.data;
    if (![start_at, end_at].every((value) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))) {
      return fail(400, { error: 'Masukkan jadwal gelombang dalam WIB.' });
    }
    const payload = {
      name: parsed.data.name,
      description: parsed.data.description || null,
      start_at: new Date(start_at + '+07:00').toISOString(),
      end_at: new Date(end_at + '+07:00').toISOString(),
      quota: parsed.data.quota,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('registration_waves').update({ ...payload, registration_fee: 0 }).eq('id', parsed.data.id).select('id').single()
      : locals.supabase.rpc('create_spmb_wave', { payload });

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Gelombang pendaftaran berhasil disimpan.' };
  },

  deleteWave: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat menghapus gelombang.' });
    }
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID gelombang tidak valid.' });
    const { error } = await locals.supabase.from('registration_waves').delete().eq('id', id).select('id').single();
    if (error) return fail(500, { error: error.message });
    return { success: 'Gelombang pendaftaran berhasil dihapus.' };
  }
};
