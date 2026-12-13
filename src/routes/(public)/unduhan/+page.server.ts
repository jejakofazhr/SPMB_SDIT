import { getActiveDownloads } from '#lib/server/services/cms.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const downloads = await getActiveDownloads(locals.supabase);
  return { downloads };
};
