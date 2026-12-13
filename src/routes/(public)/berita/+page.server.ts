import type { Post } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 9;

export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams.get('q')?.trim() ?? '';
  const category = url.searchParams.get('category')?.trim() ?? 'all';
  const pageNum = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);

  if (!locals.supabase) {
    return {
      posts: [] as Post[],
      categories: [] as string[],
      totalCount: 0,
      pageNum,
      totalPages: 1,
      q,
      category
    };
  }

  let query = locals.supabase
    .from('posts')
    .select('*', { count: 'exact' })
    .eq('status', 'published')
    .order('published_at', { ascending: false });

  if (category !== 'all') {
    query = query.eq('category', category);
  }
  if (q) {
    query = query.or(`title.ilike.%${q}%,excerpt.ilike.%${q}%`);
  }

  const from = (pageNum - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const [postsRes, catsRes] = await Promise.all([
    query.range(from, to),
    locals.supabase.from('posts').select('category').eq('status', 'published')
  ]);

  const totalCount = postsRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const categories = Array.from(
    new Set((catsRes.data ?? []).map((row) => row.category).filter(Boolean))
  ).sort();

  return {
    posts: postsRes.data ?? [],
    categories,
    totalCount,
    pageNum,
    totalPages,
    q,
    category
  };
};
