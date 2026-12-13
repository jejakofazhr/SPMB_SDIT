import { error, fail } from '@sveltejs/kit';
import { academicYearSchema, registrationWaveSchema } from '#lib/schemas/spmb.schema';
import type { AcademicYear, RegistrationWave } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return {
      years: [] as AcademicYear[],
      archivedIds: [] as string[],
      openWaveIds: [] as string[],
      waves: [] as RegistrationWave[],
      waveCounts: {} as Record<string, number>
    };
  }

  const [yearsRes, wavesRes, regsRes] = await Promise.all([
    locals.supabase.from('academic_years').select('*').order('start_date', { ascending: false }),
    locals.supabase.from('registration_waves').select('*').order('start_at', { ascending: true }),
    locals.supabase.rpc('spmb_wave_counts')
  ]);
  if (yearsRes.error || wavesRes.error || regsRes.error) {
    error(500, 'Gagal memuat tahun ajaran dan kuota.');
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
  const archivedIds = (yearsRes.data ?? [])
    .filter((y) => y.archived_at || (!y.is_active && occupiedYears.has(y.id)))
    .map((y) => y.id);

  return {
    archivedIds,
    openWaveIds: (regsRes.data ?? []).filter((row) => row.is_open).map((row) => row.wave_id),
    years: yearsRes.data ?? [],
    waves: wavesRes.data ?? [],
    waveCounts
  };
};

export const actions: Actions = {
  saveYear: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat mengatur tahun ajaran.' });
    }

    const fd = await request.formData();
    const parsed = academicYearSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      name: String(fd.get('name') ?? ''),
      start_date: String(fd.get('start_date') ?? ''),
      end_date: String(fd.get('end_date') ?? ''),
      total_quota: fd.get('total_quota') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, {
        error: parsed.error.issues[0]?.message ?? 'Periksa data tahun ajaran.'
      });
    }

    const { error } = await locals.supabase.rpc('save_spmb_year', { payload: parsed.data });
    if (error) return fail(400, { error: error.message });
    return { success: 'Tahun ajaran berhasil disimpan.' };
  },

  deleteYear: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat menghapus tahun ajaran.' });
    }
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID tahun ajaran tidak valid.' });
    const { error } = await locals.supabase.from('academic_years').delete().eq('id', id).select('id').single();
    if (error) return fail(500, { error: error.message });
    return { success: 'Tahun ajaran berhasil dihapus.' };
  },

  saveWave: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat mengatur gelombang SPMB.' });
    }

    const fd = await request.formData();
    const parsed = registrationWaveSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      academic_year_id: String(fd.get('academic_year_id') ?? ''),
      name: String(fd.get('name') ?? ''),
      description: String(fd.get('description') ?? ''),
      start_at: String(fd.get('start_at') ?? ''),
      end_at: String(fd.get('end_at') ?? ''),
      quota: fd.get('quota') ?? 0,
      registration_fee: fd.get('registration_fee') ?? 0,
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
      academic_year_id: parsed.data.academic_year_id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      start_at: new Date(start_at + '+07:00').toISOString(),
      end_at: new Date(end_at + '+07:00').toISOString(),
      quota: parsed.data.quota,
      registration_fee: parsed.data.registration_fee,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('registration_waves').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('registration_waves').insert(payload);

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
    const { error } = await locals.supabase.from('registration_waves').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Gelombang pendaftaran berhasil dihapus.' };
  }
};
