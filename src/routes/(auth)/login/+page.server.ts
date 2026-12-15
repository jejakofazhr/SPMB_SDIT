import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getRoleHomePath } from '#lib/config/status-registry';
import { loginSchema } from '#lib/schemas/auth.schema';
import { internalAuthEmail } from '#lib/server/auth-accounts';
import { sanitizeRedirectPath } from '#lib/server/supabase';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
  return {
    next: sanitizeRedirectPath(url.searchParams.get('next'), ''),
    registered: url.searchParams.get('registered') === '1',
    supabaseConfigured: locals.supabaseConfigured
  };
};

export const actions: Actions = {
  default: async ({ request, locals, url }) => {
    const formData = await request.formData();
    const raw = {
      identifier: String(formData.get('identifier') ?? formData.get('email') ?? ''),
      password: String(formData.get('password') ?? '')
    };

    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      return fail(400, {
        identifier: raw.identifier,
        fieldErrors,
        formError: 'Periksa kembali email atau username dan kata sandi yang Anda masukkan.'
      });
    }

    if (!locals.supabase) {
      return fail(503, {
        identifier: parsed.data.identifier,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Layanan masuk sedang tidak tersedia. Silakan coba lagi nanti.'
      });
    }

    const { identifier } = parsed.data;
    const { data, error } = await locals.supabase.auth.signInWithPassword({
      email: identifier.includes('@') ? identifier : internalAuthEmail(identifier),
      password: parsed.data.password
    });

    if (error || !data.user) {
      return fail(401, {
        identifier,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Email, username, atau kata sandi tidak sesuai, atau akun belum terverifikasi.'
      });
    }

    const { data: profile } = await locals.supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    const defaultHome = getRoleHomePath(profile?.role);
    const nextParam = sanitizeRedirectPath(
      String(formData.get('next') ?? url.searchParams.get('next') ?? ''),
      defaultHome
    );

    throw redirect(303, nextParam);
  }
};
