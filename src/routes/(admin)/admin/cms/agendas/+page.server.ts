import { fail } from '@sveltejs/kit';
import { agendaSchema } from '#lib/schemas/cms.schema';
import type { Agenda } from '#lib/types/database.types';
import { slugify } from '#lib/utils/slug';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) return { agendas: [] as Agenda[] };
  const { data } = await locals.supabase
    .from('agendas')
    .select('*')
    .order('start_at', { ascending: true });
  return { agendas: data ?? [] };
};

export const actions: Actions = {
  save: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = agendaSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      title: String(fd.get('title') ?? ''),
      slug: String(fd.get('slug') ?? ''),
      description: String(fd.get('description') ?? ''),
      location: String(fd.get('location') ?? ''),
      start_at: String(fd.get('start_at') ?? ''),
      end_at: String(fd.get('end_at') ?? ''),
      status: String(fd.get('status') ?? 'upcoming'),
      is_featured: fd.get('is_featured') === 'on'
    });

    if (!parsed.success) {
      return fail(400, { error: 'Lengkapi judul dan waktu mulai agenda.' });
    }

    const startIso = new Date(parsed.data.start_at).toISOString();
    const endIso = parsed.data.end_at ? new Date(parsed.data.end_at).toISOString() : null;
    if (endIso && new Date(endIso) < new Date(startIso)) {
      return fail(400, { error: 'Waktu selesai tidak boleh mendahului waktu mulai.' });
    }

    const payload = {
      title: parsed.data.title,
      slug: slugify(parsed.data.slug || parsed.data.title) || `agenda-${Date.now()}`,
      description: parsed.data.description || null,
      location: parsed.data.location || null,
      start_at: startIso,
      end_at: endIso,
      status: parsed.data.status,
      is_featured: parsed.data.is_featured,
      created_by: locals.user?.id ?? null
    };

    const query = parsed.data.id
      ? locals.supabase.from('agendas').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('agendas').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Agenda sekolah berhasil disimpan.' };
  },

  delete: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID agenda tidak valid.' });
    const { error } = await locals.supabase.from('agendas').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Agenda berhasil dihapus.' };
  }
};
