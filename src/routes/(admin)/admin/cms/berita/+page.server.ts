import { fail } from '@sveltejs/kit';
import { postSchema } from '#lib/schemas/cms.schema';
import type { Post } from '#lib/types/database.types';
import { slugify } from '#lib/utils/slug';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) return { posts: [] as Post[] };
  const { data } = await locals.supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false });
  return { posts: data ?? [] };
};

export const actions: Actions = {
  save: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = postSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      title: String(fd.get('title') ?? ''),
      slug: String(fd.get('slug') ?? ''),
      category: String(fd.get('category') ?? 'Berita'),
      excerpt: String(fd.get('excerpt') ?? ''),
      content: String(fd.get('content') ?? ''),
      cover_image_url: String(fd.get('cover_image_url') ?? ''),
      status: String(fd.get('status') ?? 'draft')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Periksa judul, kategori, dan isi berita (minimal 10 karakter).' });
    }

    const finalSlug = slugify(parsed.data.slug || parsed.data.title) || `berita-${Date.now()}`;
    const publishedAt = parsed.data.status === 'published' ? new Date().toISOString() : null;

    const payload = {
      title: parsed.data.title,
      slug: finalSlug,
      category: parsed.data.category,
      excerpt: parsed.data.excerpt || null,
      content: parsed.data.content,
      cover_image_url: parsed.data.cover_image_url || null,
      status: parsed.data.status,
      ...(publishedAt ? { published_at: publishedAt } : {}),
      author_id: locals.user?.id ?? null
    };

    const query = parsed.data.id
      ? locals.supabase.from('posts').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('posts').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Berita berhasil disimpan.' };
  },

  delete: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID berita tidak valid.' });
    const { error } = await locals.supabase.from('posts').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Berita berhasil dihapus.' };
  }
};
