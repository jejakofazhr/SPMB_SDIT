import { getSiteSettings } from '#lib/server/services/cms.service';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.user) {
    setHeaders({
      'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'
    });
  }

  const settings = await getSiteSettings(locals.supabase);
  return {
    settings,
    profile: locals.profile,
    supabaseConfigured: locals.supabaseConfigured
  };
};
