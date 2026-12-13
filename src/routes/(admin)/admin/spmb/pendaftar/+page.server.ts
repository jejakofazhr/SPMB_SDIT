import { registrationReport } from '#lib/server/services/spmb.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => registrationReport(locals.supabase, url.searchParams);
