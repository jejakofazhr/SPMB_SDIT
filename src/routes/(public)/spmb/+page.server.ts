import { getActiveWaveContext } from '#lib/server/services/spmb.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const { activeYear, waves } = await getActiveWaveContext(locals.supabase, true);
  return {
    activeYear,
    waves
  };
};
