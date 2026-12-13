import { fail } from '@sveltejs/kit';
import { siteSettingsAdminSchema, userRoleUpdateSchema } from '#lib/schemas/cms.schema';
import { getSiteSettings } from '#lib/server/services/cms.service';
import type { Json, Profile } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const settings = await getSiteSettings(locals.supabase);
  if (!locals.supabase) {
    return { settings, users: [] as Profile[] };
  }

  const { data: users } = await locals.supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  return {
    settings,
    users: users ?? []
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

    const { error } = await locals.supabase
      .from('profiles')
      .update({ role: parsed.data.role })
      .eq('id', parsed.data.profile_id);

    if (error) return fail(500, { error: error.message });
    return { success: 'Peran pengguna berhasil diperbarui.' };
  }
};
