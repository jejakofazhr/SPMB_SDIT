import { getSiteSettings } from '#lib/server/services/cms.service';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, route }) => {
  const scope = route.id === '/(public)' ? 'home' : route.id === '/(public)/profil' ? 'profile' : 'navigation';
  const settings = await getSiteSettings(locals.supabase, scope);
  return { settings };
};
