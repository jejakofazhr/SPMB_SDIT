import { getHomePageData } from '#lib/server/services/cms.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const home = await getHomePageData(locals.supabase);
  return { home };
};
