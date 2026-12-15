import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { registerSchema } from '#lib/schemas/auth.schema';
import { isInternalAuthEmail, signupFailure } from '#lib/server/auth-accounts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  return {
    supabaseConfigured: locals.supabaseConfigured
  };
};

export const actions: Actions = {
  default: async ({ request, locals, url }) => {
    const formData = await request.formData();
    const raw = {
      full_name: String(formData.get('full_name') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      confirm_password: String(formData.get('confirm_password') ?? '')
    };

    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      return fail(400, {
        values: {
          full_name: raw.full_name,
          phone: raw.phone,
          email: raw.email
        },
        fieldErrors,
        formError: 'Lengkapi seluruh data pendaftaran dengan format yang benar.'
      });
    }

    const { full_name, phone, email, password } = parsed.data;
    const values = { full_name, phone, email };

    if (isInternalAuthEmail(email)) {
      const fieldErrors: Record<string, string[] | undefined> = { email: ['Gunakan alamat email yang dapat menerima pesan.'] };
      return fail(400, {
        values,
        fieldErrors,
        formError: 'Periksa kembali alamat email yang Anda masukkan.'
      });
    }

    if (!locals.supabase) {
      return fail(503, {
        values,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Layanan pendaftaran sedang mengalami gangguan. Silakan coba lagi nanti.'
      });
    }

    const { error } = await locals.supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${url.origin}/auth/confirm`,
        data: { full_name, phone }
      }
    });

    const failure = error && signupFailure(error);
    if (error && error.code !== 'email_exists' && error.code !== 'user_already_exists' && failure?.status !== 400) {
      console.error('SPMB signup failed', { code: error.code, status: error.status });
    }
    if (failure) {
      return fail(failure.status, {
        values,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: failure.message
      });
    }

    throw redirect(303, '/login?registered=1');
  }
};
