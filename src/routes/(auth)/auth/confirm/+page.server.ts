import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  const code = url.searchParams.get('code');
  if (code && locals.supabase) {
    const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(303, '/portal');
  }

  return { hasToken: Boolean(url.searchParams.get('token_hash')) };
};

export const actions: Actions = {
  default: async ({ locals, url }) => {
    const tokenHash = url.searchParams.get('token_hash');
    if (!locals.supabase) return fail(503, { error: 'Layanan konfirmasi sedang tidak tersedia. Coba lagi nanti.' });
    if (!tokenHash) return fail(400, { error: 'Tautan konfirmasi tidak lengkap.' });

    const { error } = await locals.supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'signup' });
    if (error?.code === 'otp_expired' || error?.code === 'access_denied') {
      return fail(400, { error: 'Tautan konfirmasi sudah kedaluwarsa atau telah digunakan.' });
    }
    if (error) return fail(503, { error: 'Email belum dapat dikonfirmasi. Coba lagi nanti.' });

    redirect(303, '/portal');
  }
};
