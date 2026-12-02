import { redirect } from '@sveltejs/kit';
import { isStaffRole } from '#lib/server/supabase';
import type { LayoutServerLoad } from './$types';

// Require server round-trip on client-side navigations so hooks.server.ts cannot be bypassed.
export const load: LayoutServerLoad = async ({ locals, url }) => {
  if (!locals.user) {
    const nextParam = encodeURIComponent(`${url.pathname}${url.search}`);
    throw redirect(303, `/login?next=${nextParam}`);
  }

  const role = locals.profile?.role ?? 'student';
  if (role !== 'student') {
    throw redirect(303, isStaffRole(role) ? '/admin' : '/');
  }

  return {
    user: locals.user,
    profile: locals.profile
  };
};
