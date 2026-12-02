import { redirect } from '@sveltejs/kit';
import { getRoleHomePath } from '#lib/config/status-registry';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  const isGuestOnly = url.pathname === '/login' || url.pathname === '/register';
  if (isGuestOnly && locals.user) {
    throw redirect(303, getRoleHomePath(locals.profile?.role));
  }

  return {
    supabaseConfigured: locals.supabaseConfigured
  };
};
