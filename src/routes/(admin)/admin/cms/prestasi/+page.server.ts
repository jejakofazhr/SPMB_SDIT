import { fail } from '@sveltejs/kit';
import { achievementSchema, extracurricularSchema } from '#lib/schemas/cms.schema';
import type { Achievement, Extracurricular } from '#lib/types/database.types';
import { slugify } from '#lib/utils/slug';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return {
      achievements: [] as Achievement[],
      extracurriculars: [] as Extracurricular[]
    };
  }

  const [achRes, eksRes] = await Promise.all([
    locals.supabase.from('achievements').select('*').order('achieved_at', { ascending: false }),
    locals.supabase.from('extracurriculars').select('*').order('sort_order', { ascending: true })
  ]);

  return {
    achievements: achRes.data ?? [],
    extracurriculars: eksRes.data ?? []
  };
};

export const actions: Actions = {
  saveAchievement: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = achievementSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      title: String(fd.get('title') ?? ''),
      category: String(fd.get('category') ?? 'Akademik'),
      level: String(fd.get('level') ?? 'Kabupaten'),
      rank_badge: String(fd.get('rank_badge') ?? 'Juara 1'),
      achieved_at: String(fd.get('achieved_at') ?? ''),
      student_or_team: String(fd.get('student_or_team') ?? ''),
      description: String(fd.get('description') ?? ''),
      image_url: String(fd.get('image_url') ?? ''),
      status: String(fd.get('status') ?? 'published')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Periksa judul, tingkat, peringkat, dan tanggal prestasi.' });
    }

    const payload = {
      title: parsed.data.title,
      category: parsed.data.category,
      level: parsed.data.level,
      rank_badge: parsed.data.rank_badge,
      achieved_at: parsed.data.achieved_at,
      student_or_team: parsed.data.student_or_team || null,
      description: parsed.data.description || null,
      image_url: parsed.data.image_url || null,
      status: parsed.data.status
    };

    const query = parsed.data.id
      ? locals.supabase.from('achievements').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('achievements').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Data prestasi berhasil disimpan.' };
  },

  deleteAchievement: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID prestasi tidak valid.' });
    const { error } = await locals.supabase.from('achievements').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Data prestasi berhasil dihapus.' };
  },

  saveExtracurricular: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = extracurricularSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      name: String(fd.get('name') ?? ''),
      slug: String(fd.get('slug') ?? ''),
      icon_name: String(fd.get('icon_name') ?? 'trophy'),
      icon_theme: String(fd.get('icon_theme') ?? 'emerald'),
      schedule: String(fd.get('schedule') ?? ''),
      coach_name: String(fd.get('coach_name') ?? ''),
      description: String(fd.get('description') ?? ''),
      image_url: String(fd.get('image_url') ?? ''),
      sort_order: fd.get('sort_order') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, { error: 'Lengkapi nama ekstrakurikuler.' });
    }

    const payload = {
      name: parsed.data.name,
      slug: slugify(parsed.data.slug || parsed.data.name) || `ekskul-${Date.now()}`,
      icon_name: parsed.data.icon_name,
      icon_theme: parsed.data.icon_theme,
      schedule: parsed.data.schedule || null,
      coach_name: parsed.data.coach_name || null,
      description: parsed.data.description || null,
      image_url: parsed.data.image_url || null,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('extracurriculars').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('extracurriculars').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Data ekstrakurikuler berhasil disimpan.' };
  },

  deleteExtracurricular: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID ekstrakurikuler tidak valid.' });
    const { error } = await locals.supabase.from('extracurriculars').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Ekstrakurikuler berhasil dihapus.' };
  }
};
