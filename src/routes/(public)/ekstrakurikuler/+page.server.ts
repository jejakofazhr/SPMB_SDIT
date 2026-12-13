import type { Extracurricular } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return { extracurriculars: [] as Extracurricular[] };
  }

  const { data } = await locals.supabase
    .from('extracurriculars')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return { extracurriculars: data ?? [] };
};
