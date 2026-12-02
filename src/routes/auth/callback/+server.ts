import { redirect } from '@sveltejs/kit';
import { sanitizeRedirectPath } from '#lib/server/supabase';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, locals }) => {
  const code = url.searchParams.get('code');
  const next = sanitizeRedirectPath(url.searchParams.get('next'), '/portal');

  if (code && locals.supabase) {
    const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      throw redirect(303, next);
    }
  }

  throw redirect(303, '/login');
};
