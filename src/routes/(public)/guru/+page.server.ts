import { getActiveStaffMembers } from '#lib/server/services/cms.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const staff = await getActiveStaffMembers(locals.supabase);
  return { staff };
};
