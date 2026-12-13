import { error } from '@sveltejs/kit';
import type { Post } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
  if (!locals.supabase) {
    throw error(404, 'Artikel tidak ditemukan.');
  }

  const { data: post } = await locals.supabase
    .from('posts')
    .select('*')
    .eq('slug', params.slug)
    .eq('status', 'published')
    .maybeSingle();

  if (!post) {
    throw error(404, 'Artikel tidak ditemukan atau belum dipublikasikan.');
  }

  const { data: related } = await locals.supabase
    .from('posts')
    .select('*')
    .eq('status', 'published')
    .neq('id', post.id)
    .order('published_at', { ascending: false })
    .limit(3);

  return {
    post,
    related: (related ?? []) as Post[]
  };
};
