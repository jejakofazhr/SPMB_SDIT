import { createServerClient } from '@supabase/ssr';
import { redirect } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import { getRoleHomePath } from '#lib/config/status-registry';
import { canAccessAdminPath, isStaffRole, isSupabaseConfigured } from '#lib/server/supabase';
import type { Database } from '#lib/types/database.types';

const supabaseHandle: Handle = async ({ event, resolve }) => {
  const configured = isSupabaseConfigured();
  event.locals.supabaseConfigured = configured;

  if (!configured || !PUBLIC_SUPABASE_URL || !PUBLIC_SUPABASE_ANON_KEY) {
    event.locals.supabase = null;
    event.locals.safeGetSession = async () => ({ session: null, user: null });
    event.locals.session = null;
    event.locals.user = null;
    event.locals.profile = null;
    return resolve(event);
  }

  event.locals.supabase = createServerClient<Database>(
    PUBLIC_SUPABASE_URL,
    PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => event.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            event.cookies.set(name, value, { ...options, path: '/' });
          });
        }
      }
    }
  );

  // Validate JWT against Supabase Auth server instead of trusting cookie session alone.
  event.locals.safeGetSession = async () => {
    const client = event.locals.supabase;
    if (!client) return { session: null, user: null };

    const {
      data: { user },
      error
    } = await client.auth.getUser();

    if (error || !user) {
      return { session: null, user: null };
    }

    const {
      data: { session }
    } = await client.auth.getSession();

    return { session, user };
  };

  return resolve(event, {
    filterSerializedResponseHeaders(name) {
      return name === 'content-range' || name === 'x-supabase-api-version';
    }
  });
};

const authGuardHandle: Handle = async ({ event, resolve }) => {
  const { session, user } = await event.locals.safeGetSession();
  event.locals.session = session;
  event.locals.user = user;
  event.locals.profile = null;

  if (user && event.locals.supabase) {
    const { data: profile } = await event.locals.supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    event.locals.profile = profile;
  }

  const { pathname, search } = event.url;
  const isPortalRoute = pathname === '/portal' || pathname.startsWith('/portal/');
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isGuestOnlyAuthRoute = pathname === '/login' || pathname === '/register';

  if (isPortalRoute || isAdminRoute) {
    if (!user) {
      const nextParam = encodeURIComponent(`${pathname}${search}`);
      throw redirect(303, `/login?next=${nextParam}`);
    }

    const role = event.locals.profile?.role ?? 'student';

    if (isPortalRoute && role !== 'student') {
      throw redirect(303, isStaffRole(role) ? '/admin' : '/');
    }

    if (isAdminRoute && !canAccessAdminPath(pathname, role)) {
      throw redirect(303, isStaffRole(role) ? '/admin?denied=1' : '/portal');
    }
  }

  if (isGuestOnlyAuthRoute && user) {
    throw redirect(303, getRoleHomePath(event.locals.profile?.role));
  }

  return resolve(event);
};

export const handle: Handle = sequence(supabaseHandle, authGuardHandle);
