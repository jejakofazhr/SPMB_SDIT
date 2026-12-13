import type { Achievement } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return { achievements: [] as Achievement[] };
  }

  const { data } = await locals.supabase
    .from('achievements')
    .select('*')
    .eq('status', 'published')
    .order('achieved_at', { ascending: false });

  return { achievements: data ?? [] };
};
