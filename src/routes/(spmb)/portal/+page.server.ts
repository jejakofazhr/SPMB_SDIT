import { applyCorrection, getCorrection } from '#lib/server/services/correction.service';
import { error, fail, redirect } from '@sveltejs/kit';
import {
  getActiveWaveContext,
  getStudentHistory,
  getStudentRegistrationBundle
} from '#lib/server/services/spmb.service';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const userId = locals.user?.id;
  if (!userId || !locals.supabase) redirect(303, '/login?next=%2Fportal');

  const [waveContext, records] = await Promise.all([
    getActiveWaveContext(locals.supabase),
    getStudentHistory(locals.supabase, userId)
  ]);
  const activeId = waveContext.activeYear?.id ?? null;
  const history = records.filter(record => record.wave.academic_year_id !== activeId);
  const requested = url.searchParams.get('riwayat');
  const selected = history.find(record => record.id === requested);
  if (requested && !selected) error(404, 'Riwayat pendaftaran tidak ditemukan.');
  const bundle = await getStudentRegistrationBundle(
    locals.supabase, userId, selected?.wave.academic_year_id ?? activeId, selected?.id
  );
  if (selected && !bundle.registration) error(404, 'Riwayat pendaftaran tidak ditemukan.');
  const round = !selected && bundle.registration?.status === 'revision_needed'
    ? (await getCorrection(locals.supabase, bundle.registration.id)).round : null;
  return { round, bundle, waveContext, history, archived: Boolean(selected) };
};

export const actions: Actions = {
  correction: async ({ request, locals }) => {
    if (!locals.supabase || !locals.user || locals.profile?.role !== 'student') {
      return fail(403, { error: 'Masuk sebagai pemilik pendaftaran.' });
    }
    const fd = await request.formData();
    const id = String(fd.get('registration_id') ?? '');
    const action = fd.get('action');
    const version = Number(fd.get('version'));
    if (!id || (action !== 'save' && action !== 'submit') || version < 1) {
      return fail(400, { error: 'Permintaan koreksi tidak valid.' });
    }
    const { data } = await locals.supabase.from('registrations')
      .select('id,wave:registration_waves!inner(year:academic_years!inner(is_active))')
      .eq('id', id).eq('user_id', locals.user.id).eq('status', 'revision_needed')
      .eq('wave.year.is_active', true).maybeSingle();
    if (!data) return fail(409, { error: 'Koreksi tidak tersedia. Muat ulang portal.' });

    const changes = Object.fromEntries([...fd].filter(([k]) => k.startsWith('change:'))
      .map(([k,v]) => [k.slice(7), v]));
    const result = await applyCorrection(locals.supabase, id, action, version, { changes });
    if (result.error) return fail(400, { error: result.error });
    return { version: result.version, submitted: action === 'submit' };
  }
};
