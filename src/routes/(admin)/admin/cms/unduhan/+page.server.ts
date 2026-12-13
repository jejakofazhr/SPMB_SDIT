import { fail } from '@sveltejs/kit';
import { publicDownloadSchema } from '#lib/schemas/cms.schema';
import type { PublicDownload } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) return { downloads: [] as PublicDownload[] };
  const { data } = await locals.supabase
    .from('public_downloads')
    .select('*')
    .order('published_at', { ascending: false });
  return { downloads: data ?? [] };
};

export const actions: Actions = {
  save: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = publicDownloadSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      title: String(fd.get('title') ?? ''),
      category: String(fd.get('category') ?? 'spmb'),
      file_url: String(fd.get('file_url') ?? ''),
      file_name: String(fd.get('file_name') ?? ''),
      file_size_bytes: fd.get('file_size_bytes') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, { error: 'Lengkapi judul dokumen dan unggah berkas PDF yang valid.' });
    }

    const payload = {
      title: parsed.data.title,
      category: parsed.data.category,
      file_url: parsed.data.file_url,
      file_name: parsed.data.file_name,
      file_size_bytes: parsed.data.file_size_bytes,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('public_downloads').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('public_downloads').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Dokumen Pusat Unduhan berhasil disimpan.' };
  },

  delete: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID dokumen tidak valid.' });
    const { error } = await locals.supabase.from('public_downloads').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Dokumen berhasil dihapus.' };
  }
};
