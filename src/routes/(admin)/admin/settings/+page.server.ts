import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import { internalAccountSchema, internalPasswordSchema } from '#lib/schemas/auth.schema';
import { siteSettingsAdminSchema, userRoleUpdateSchema } from '#lib/schemas/cms.schema';
import { internalAuthEmail } from '#lib/server/auth-accounts';
import { getSiteSettings } from '#lib/server/services/cms.service';
import { createAdminClient, postgrestContains } from '#lib/server/supabase';
import type { Json } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

const PAGE_SIZE = 25;
const staffRoles = ['admin', 'editor', 'verifier'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.profile?.role !== 'admin') error(403, 'Hanya Admin yang dapat membuka pengaturan.');
  if (url.searchParams.get('tab') !== 'pengguna') {
    return { tab: 'identitas' as const, settings: await getSiteSettings(locals.supabase) };
  }
  if (!locals.supabase) error(503, 'Daftar pengguna sedang tidak tersedia.');

  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
  const requestedPage = Number(url.searchParams.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10_000_000
    ? requestedPage : 1;

  let query = locals.supabase
    .from('profiles')
    .select('id, full_name, username, email, role', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id');

  if (q) {
    const pattern = postgrestContains(q);
    query = query.or(`full_name.ilike.${pattern},username.ilike.${pattern},and(username.is.null,email.ilike.${pattern})`);
  }

  const offset = (page - 1) * PAGE_SIZE;
  const result = await query.range(offset, offset + PAGE_SIZE - 1);
  if (result.error && result.status !== 416) error(503, 'Daftar pengguna sedang tidak tersedia.');

  return {
    tab: 'pengguna' as const,
    q,
    page,
    total: result.count ?? 0,
    totalPages: Math.max(1, Math.ceil((result.count ?? 0) / PAGE_SIZE)),
    users: (result.data ?? []).map((user) => ({ ...user, email: user.username ? null : user.email }))
  };
};

export const actions: Actions = {
  saveSettings: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat mengubah pengaturan situs.' });
    }

    const fd = await request.formData();
    const parsed = siteSettingsAdminSchema.safeParse({
      school_name: String(fd.get('school_name') ?? ''),
      tagline: String(fd.get('tagline') ?? ''),
      logo_url: String(fd.get('logo_url') ?? ''),
      address: String(fd.get('address') ?? ''),
      email: String(fd.get('email') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      whatsapp_number: String(fd.get('whatsapp_number') ?? ''),
      cta_eyebrow: String(fd.get('cta_eyebrow') ?? ''),
      cta_title: String(fd.get('cta_title') ?? ''),
      cta_subtitle: String(fd.get('cta_subtitle') ?? ''),
      instagram: String(fd.get('instagram') ?? ''),
      facebook: String(fd.get('facebook') ?? ''),
      youtube: String(fd.get('youtube') ?? ''),
      tiktok: String(fd.get('tiktok') ?? '')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Periksa format identitas, email, atau tautan media sosial.' });
    }

    const socialLinks: Json = {
      instagram: parsed.data.instagram,
      facebook: parsed.data.facebook,
      youtube: parsed.data.youtube,
      tiktok: parsed.data.tiktok
    };

    const { error } = await locals.supabase
      .from('site_settings')
      .update({
        school_name: parsed.data.school_name,
        tagline: parsed.data.tagline,
        logo_url: parsed.data.logo_url || null,
        address: parsed.data.address,
        email: parsed.data.email,
        phone: parsed.data.phone,
        whatsapp_number: parsed.data.whatsapp_number,
        cta_eyebrow: parsed.data.cta_eyebrow,
        cta_title: parsed.data.cta_title,
        cta_subtitle: parsed.data.cta_subtitle,
        social_links: socialLinks
      })
      .eq('id', 1);

    if (error) return fail(500, { error: error.message });
    return { success: 'Pengaturan identitas situs dan kontak berhasil disimpan.' };
  },

  updateRole: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    if (locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya peran Admin yang dapat mengubah peran pengguna.' });
    }

    const fd = await request.formData();
    const parsed = userRoleUpdateSchema.safeParse({
      profile_id: String(fd.get('profile_id') ?? ''),
      role: String(fd.get('role') ?? '')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Data pengguna atau peran tidak valid.' });
    }

    // Prevent the currently logged-in admin from accidentally removing their own admin access.
    if (parsed.data.profile_id === locals.user?.id && parsed.data.role !== 'admin') {
      return fail(400, {
        error: 'Anda tidak dapat menurunkan peran akun Admin yang sedang digunakan.'
      });
    }

    const { data, error } = await locals.supabase
      .from('profiles')
      .update({ role: parsed.data.role })
      .eq('id', parsed.data.profile_id)
      .select('id')
      .maybeSingle();

    if (error?.code === '23514') return fail(400, { error: 'Pilih peran staf untuk akun internal.' });
    if (error) return fail(500, { error: 'Peran pengguna belum dapat diperbarui.' });
    if (!data) return fail(404, { error: 'Akun pengguna tidak ditemukan.' });
    return { success: 'Peran pengguna berhasil diperbarui.' };
  },

  createInternal: async ({ request, locals }) => {
    if (!locals.user || locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya Admin yang dapat membuat akun internal.' });
    }

    const fd = await request.formData();
    const values = {
      full_name: String(fd.get('full_name') ?? ''),
      username: String(fd.get('username') ?? ''),
      role: String(fd.get('role') ?? '')
    };
    const parsed = internalAccountSchema.safeParse({ ...values, password: fd.get('password') });
    if (!parsed.success) {
      const fields = z.flattenError(parsed.error).fieldErrors;
      return fail(400, {
        error: fields.full_name?.[0] ?? fields.username?.[0] ?? fields.password?.[0] ?? 'Pilih peran akun.',
        createValues: values
      });
    }

    const admin = createAdminClient();
    if (!admin) return fail(503, { error: 'Layanan akun internal sedang tidak tersedia.', createValues: values });

    const { full_name, username, password, role } = parsed.data;
    const { error } = await admin.auth.admin.createUser({
      email: internalAuthEmail(username),
      email_confirm: true,
      password,
      user_metadata: { full_name },
      app_metadata: { internal_username: username, internal_role: role }
    });

    if (error?.code === 'email_exists' || error?.code === 'user_already_exists') {
      return fail(409, { error: 'Username sudah digunakan.', createValues: values });
    }
    if (error?.code === 'weak_password') {
      return fail(400, { error: 'Gunakan kata sandi awal yang lebih kuat.', createValues: values });
    }
    if (error) {
      const { data: existing } = await admin.from('profiles').select('id').eq('username', username).maybeSingle();
      if (existing) return fail(409, { error: 'Username sudah digunakan.', createValues: values });
      console.error('Internal account creation failed', { code: error.code, status: error.status });
      return fail(503, { error: 'Akun internal belum dapat dibuat. Silakan coba lagi.', createValues: values });
    }
    return { success: `Akun ${username} sudah aktif.` };
  },

  resetPassword: async ({ request, locals }) => {
    if (!locals.user || locals.profile?.role !== 'admin') {
      return fail(403, { error: 'Hanya Admin yang dapat mengatur ulang kata sandi.' });
    }
    if (!locals.supabase) return fail(503, { error: 'Layanan akun internal sedang tidak tersedia.' });

    const fd = await request.formData();
    const parsed = internalPasswordSchema.safeParse({ profile_id: fd.get('profile_id'), password: fd.get('password') });
    if (!parsed.success) {
      return fail(400, { error: z.flattenError(parsed.error).fieldErrors.password?.[0] ?? 'Akun tidak valid.' });
    }

    const { data: account, error: profileError } = await locals.supabase.from('profiles')
      .select('id, username')
      .eq('id', parsed.data.profile_id)
      .not('username', 'is', null)
      .in('role', staffRoles)
      .maybeSingle();
    if (profileError) return fail(503, { error: 'Akun internal belum dapat diperiksa.' });
    if (!account) return fail(404, { error: 'Akun internal tidak ditemukan.' });

    const admin = createAdminClient();
    if (!admin) return fail(503, { error: 'Layanan akun internal sedang tidak tersedia.' });

    const { error } = await admin.auth.admin.updateUserById(account.id, { password: parsed.data.password });
    if (error?.code === 'weak_password') return fail(400, { error: 'Gunakan kata sandi baru yang lebih kuat.' });
    if (error) {
      console.error('Internal password reset failed', { code: error.code, status: error.status });
      return fail(503, { error: 'Kata sandi belum dapat diatur ulang. Silakan coba lagi.' });
    }
    return { success: `Kata sandi ${account.username} berhasil diperbarui.` };
  }
};
