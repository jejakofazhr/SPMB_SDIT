import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getRoleHomePath } from '#lib/config/status-registry';
import { loginSchema } from '#lib/schemas/auth.schema';
import { sanitizeRedirectPath } from '#lib/server/supabase';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, locals }) => {
  return {
    next: sanitizeRedirectPath(url.searchParams.get('next'), ''),
    registered: url.searchParams.get('registered') === '1',
    resetRequested: url.searchParams.get('reset') === '1',
    supabaseConfigured: locals.supabaseConfigured
  };
};

export const actions: Actions = {
  default: async ({ request, locals, url }) => {
    const formData = await request.formData();
    const raw = {
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? '')
    };

    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      return fail(400, {
        email: raw.email,
        fieldErrors,
        formError: 'Periksa kembali email dan kata sandi yang Anda masukkan.'
      });
    }

    if (!locals.supabase) {
      return fail(503, {
        email: parsed.data.email,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError:
          'Koneksi Supabase belum dikonfigurasi pada file .env. Salin .env.example lalu isi PUBLIC_SUPABASE_URL dan PUBLIC_SUPABASE_ANON_KEY.'
      });
    }

    const { data, error } = await locals.supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password
    });

    if (error || !data.user) {
      return fail(401, {
        email: parsed.data.email,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Email atau kata sandi tidak sesuai, atau akun belum terverifikasi.'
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
