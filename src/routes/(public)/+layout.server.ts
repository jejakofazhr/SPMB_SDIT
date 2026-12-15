import { getSiteSettings } from '#lib/server/services/cms.service';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, route, setHeaders }) => {
  if (!locals.hasAuthCookie) {
    setHeaders({
      'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600',
      vary: 'Cookie'
    });
  }

  const scope = route.id === '/(public)' ? 'home' : route.id === '/(public)/profil' ? 'profile' : 'navigation';
  const settings = await getSiteSettings(locals.supabase, scope);
  return {
    settings,
    profile: locals.profile,
    supabaseConfigured: locals.supabaseConfigured
  };
};
