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
  event.locals.hasAuthCookie = false;

  if (!configured || !PUBLIC_SUPABASE_URL || !PUBLIC_SUPABASE_ANON_KEY) {
    event.locals.supabase = null;
    return resolve(event);
  }

  const storageKey = `sb-${new URL(PUBLIC_SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
  event.locals.hasAuthCookie = event.cookies.getAll().some(({ name, value }) => Boolean(value) && (
    name === storageKey || (name.startsWith(`${storageKey}.`) && /^\d+$/.test(name.slice(storageKey.length + 1)))
  ));
  const authHeaders = new Headers();
  event.locals.supabase = createServerClient<Database>(
    PUBLIC_SUPABASE_URL,
    PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions: { name: storageKey },
      cookies: {
        getAll: () => event.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            event.cookies.set(name, value, { ...options, path: '/' });
          });
          for (const [key, value] of Object.entries(headers)) authHeaders.set(key, value);
        }
      }
    }
  );

  const response = await resolve(event, {
    filterSerializedResponseHeaders(name) {
      return name === 'content-range' || name === 'x-supabase-api-version';
    }
  });
  if (event.locals.hasAuthCookie && !authHeaders.has('cache-control')) {
    authHeaders.set('cache-control', 'private, no-store');
  }
  authHeaders.forEach((value, key) => response.headers.set(key, value));
  return response;
};

const authGuardHandle: Handle = async ({ event, resolve }) => {
  const client = event.locals.supabase;
  // The cookie indicates a possible session. Supabase still verifies the user on the server.
  const user = client && event.locals.hasAuthCookie ? (await client.auth.getUser()).data.user : null;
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
