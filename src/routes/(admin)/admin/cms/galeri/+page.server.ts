import { fail } from '@sveltejs/kit';
import { gallerySchema } from '#lib/schemas/cms.schema';
import { deleteFromCmsPublic } from '#lib/server/services/storage.service';
import type { MediaAsset, MediaGallery } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return {
      galleries: [] as MediaGallery[],
      assets: [] as MediaAsset[]
    };
  }

  const [galRes, assetRes] = await Promise.all([
    locals.supabase.from('media_galleries').select('*').order('event_date', { ascending: false }),
    locals.supabase.from('media_assets').select('*').order('created_at', { ascending: false }).limit(60)
  ]);

  return {
    galleries: galRes.data ?? [],
    assets: assetRes.data ?? []
  };
};

export const actions: Actions = {
  saveGallery: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = gallerySchema.safeParse({
      id: String(fd.get('id') ?? ''),
      title: String(fd.get('title') ?? ''),
      type: String(fd.get('type') ?? 'photo'),
      category: String(fd.get('category') ?? 'Kegiatan'),
      description: String(fd.get('description') ?? ''),
      thumbnail_url: String(fd.get('thumbnail_url') ?? ''),
      media_url: String(fd.get('media_url') ?? ''),
      video_embed_url: String(fd.get('video_embed_url') ?? ''),
      event_date: String(fd.get('event_date') ?? ''),
      status: String(fd.get('status') ?? 'published')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Lengkapi judul dan tautan foto atau video YouTube.' });
    }

    const payload = {
      title: parsed.data.title,
      type: parsed.data.type,
      category: parsed.data.category,
      description: parsed.data.description || null,
      thumbnail_url: parsed.data.thumbnail_url || null,
      media_url: parsed.data.media_url || null,
      video_embed_url: parsed.data.video_embed_url || null,
      event_date: parsed.data.event_date || null,
      status: parsed.data.status
    };

    const query = parsed.data.id
      ? locals.supabase.from('media_galleries').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('media_galleries').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Item galeri berhasil disimpan.' };
  },

  deleteGallery: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID galeri tidak valid.' });
    const { error } = await locals.supabase.from('media_galleries').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Item galeri berhasil dihapus.' };
  },

  deleteAsset: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const storagePath = String((await request.formData()).get('storage_path') ?? '');
    if (!storagePath) return fail(400, { error: 'Path aset tidak ditemukan.' });
    const result = await deleteFromCmsPublic(locals.supabase, storagePath);
    if (result.error) return fail(500, { error: result.error });
    return { success: 'Berkas berhasil dihapus dari Media Library.' };
  }
};
