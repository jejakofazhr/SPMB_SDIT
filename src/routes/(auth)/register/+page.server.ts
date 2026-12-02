import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { registerSchema } from '#lib/schemas/auth.schema';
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

    if (!locals.supabase) {
      return fail(503, {
        values: {
          full_name: parsed.data.full_name,
          phone: parsed.data.phone,
          email: parsed.data.email
        },
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError:
          'Koneksi Supabase belum dikonfigurasi pada file .env. Atur kredensial Supabase untuk mengaktifkan pendaftaran akun.'
      });
    }

    const { error } = await locals.supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${url.origin}/auth/callback?next=/portal`,
        data: {
          full_name: parsed.data.full_name,
          phone: parsed.data.phone
        }
      }
    });

    if (error) {
      return fail(400, {
        values: {
          full_name: parsed.data.full_name,
          phone: parsed.data.phone,
          email: parsed.data.email
        },
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Pendaftaran akun gagal diproses. Pastikan email belum terdaftar.'
      });
    }

    throw redirect(303, '/login?registered=1');
  }
};
