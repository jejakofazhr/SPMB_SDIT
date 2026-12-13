import type { MediaGallery } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return { galleries: [] as MediaGallery[] };
  }

  const { data } = await locals.supabase
    .from('media_galleries')
    .select('*')
    .eq('status', 'published')
    .order('event_date', { ascending: false });

  return { galleries: data ?? [] };
};
