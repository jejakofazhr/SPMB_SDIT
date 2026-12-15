import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { forgotPasswordSchema } from '#lib/schemas/auth.schema';
import { isInternalAuthEmail } from '#lib/server/auth-accounts';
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
      email: String(formData.get('email') ?? '')
    };

    const parsed = forgotPasswordSchema.safeParse(raw);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      return fail(400, {
        email: raw.email,
        fieldErrors,
        formError: 'Masukkan alamat email yang valid.'
      });
    }

    if (!locals.supabase) {
      return fail(503, {
        email: parsed.data.email,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Layanan pemulihan sedang tidak tersedia. Silakan coba lagi nanti.'
      });
    }

    if (isInternalAuthEmail(parsed.data.email)) {
      return { sent: true, email: parsed.data.email };
    }

    const { error } = await locals.supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${url.origin}/auth/callback?next=/portal`
    });

    if (error) {
      return fail(400, {
        email: parsed.data.email,
        fieldErrors: {} as Record<string, string[] | undefined>,
        formError: 'Permintaan pengaturan ulang kata sandi gagal diproses. Coba beberapa saat lagi.'
      });
    }

    return {
      sent: true,
      email: parsed.data.email
    };
  }
};
