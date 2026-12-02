import { redirect } from '@sveltejs/kit';
import { canAccessAdminPath, isStaffRole } from '#lib/server/supabase';
import type { LayoutServerLoad } from './$types';

// Require server round-trip on client-side navigations so hooks.server.ts cannot be bypassed.
export const load: LayoutServerLoad = async ({ locals, url }) => {
  if (!locals.user) {
    const nextParam = encodeURIComponent(`${url.pathname}${url.search}`);
    throw redirect(303, `/login?next=${nextParam}`);
  }

  const role = locals.profile?.role ?? 'student';
  if (!canAccessAdminPath(url.pathname, role)) {
    throw redirect(303, isStaffRole(role) ? '/admin?denied=1' : '/portal');
  }

  return {
    user: locals.user,
    profile: locals.profile
  };
};
