import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import {
  heroSlideSchema,
  programSchema,
  siteProfileSchema,
  testimonialSchema
} from '#lib/schemas/cms.schema';
import { getSiteSettings } from '#lib/server/services/cms.service';
import type { HeroSlide, Json, Program, SchoolFacility, Testimonial } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const settings = await getSiteSettings(locals.supabase);
  if (!locals.supabase) {
    return {
      settings,
      heroSlides: [] as HeroSlide[],
      programs: [] as Program[],
      testimonials: [] as Testimonial[]
    };
  }

  const [slidesRes, programsRes, testimonialsRes] = await Promise.all([
    locals.supabase.from('hero_slides').select('*').order('sort_order', { ascending: true }),
    locals.supabase.from('programs').select('*').order('sort_order', { ascending: true }),
    locals.supabase.from('testimonials').select('*').order('created_at', { ascending: false })
  ]);

  return {
    settings,
    heroSlides: slidesRes.data ?? [],
    programs: programsRes.data ?? [],
    testimonials: testimonialsRes.data ?? []
  };
};

function parseFacilitiesLines(raw: string): SchoolFacility[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title = '', description = '', image_url = ''] = line.split('|').map((s) => s.trim());
      return {
        title,
        description,
        ...(image_url ? { image_url } : {})
      };
    })
    .filter((f) => f.title.length > 0);
}

export const actions: Actions = {
  saveProfile: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });

    const fd = await request.formData();
    const raw = {
      school_name: String(fd.get('school_name') ?? ''),
      tagline: String(fd.get('tagline') ?? ''),
      principal_name: String(fd.get('principal_name') ?? ''),
      principal_title: String(fd.get('principal_title') ?? 'Kepala Sekolah'),
      principal_photo_url: String(fd.get('principal_photo_url') ?? ''),
      principal_quote: String(fd.get('principal_quote') ?? ''),
      principal_message: String(fd.get('principal_message') ?? ''),
      show_principal_message: fd.get('show_principal_message') === 'on',
      vision: String(fd.get('vision') ?? ''),
      missions_text: String(fd.get('missions_text') ?? ''),
      npsn: String(fd.get('npsn') ?? ''),
      accreditation: String(fd.get('accreditation') ?? ''),
      curriculum: String(fd.get('curriculum') ?? ''),
      facilities_json: String(fd.get('facilities_json') ?? '')
    };

    const parsed = siteProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(400, {
        error: 'Periksa input profil sekolah yang belum sesuai.',
        fieldErrors: z.flattenError(parsed.error).fieldErrors
      });
    }

    const missions = parsed.data.missions_text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const facilities = parseFacilitiesLines(parsed.data.facilities_json);

    const schoolProfile: Json = {
      vision: parsed.data.vision,
      missions,
      npsn: parsed.data.npsn,
      accreditation: parsed.data.accreditation,
      curriculum: parsed.data.curriculum,
      facilities,
      show_principal_message: parsed.data.show_principal_message
    };

    const { error } = await locals.supabase
      .from('site_settings')
      .update({
        school_name: parsed.data.school_name,
        tagline: parsed.data.tagline,
        principal_name: parsed.data.principal_name,
        principal_title: parsed.data.principal_title,
        principal_photo_url: parsed.data.principal_photo_url || null,
        principal_quote: parsed.data.principal_quote,
        principal_message: parsed.data.principal_message,
        school_profile: schoolProfile
      })
      .eq('id', 1);

    if (error) return fail(500, { error: error.message });
    return { success: 'Profil sekolah dan sambutan kepala sekolah berhasil disimpan.' };
  },

  saveStats: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const lines = String(fd.get('stats_lines') ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const stats: Json = lines
      .map((line) => {
        const [label = '', value = '', icon = 'users'] = line.split('|').map((s) => s.trim());
        return { label, value, icon: icon || 'users' };
      })
      .filter((item) => item.label && item.value);

    const { error } = await locals.supabase
      .from('site_settings')
      .update({ stats })
      .eq('id', 1);

    if (error) return fail(500, { error: error.message });
    return { success: 'Pita statistik sekolah berhasil diperbarui.' };
  },

  saveSlide: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = heroSlideSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      eyebrow: String(fd.get('eyebrow') ?? ''),
      title: String(fd.get('title') ?? ''),
      subtitle: String(fd.get('subtitle') ?? ''),
      image_url: String(fd.get('image_url') ?? ''),
      primary_cta_label: String(fd.get('primary_cta_label') ?? ''),
      primary_cta_url: String(fd.get('primary_cta_url') ?? ''),
      secondary_cta_label: String(fd.get('secondary_cta_label') ?? ''),
      secondary_cta_url: String(fd.get('secondary_cta_url') ?? ''),
      sort_order: fd.get('sort_order') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, { error: 'Data Hero Slide belum lengkap atau tidak valid.' });
    }

    const payload = {
      eyebrow: parsed.data.eyebrow || null,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle || null,
      image_url: parsed.data.image_url,
      primary_cta_label: parsed.data.primary_cta_label || null,
      primary_cta_url: parsed.data.primary_cta_url || null,
      secondary_cta_label: parsed.data.secondary_cta_label || null,
      secondary_cta_url: parsed.data.secondary_cta_url || null,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('hero_slides').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('hero_slides').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Hero Slide berhasil disimpan.' };
  },

  deleteSlide: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID slide tidak ditemukan.' });
    const { error } = await locals.supabase.from('hero_slides').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Hero Slide berhasil dihapus.' };
  },

  saveProgram: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = programSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      title: String(fd.get('title') ?? ''),
      description: String(fd.get('description') ?? ''),
      icon_name: String(fd.get('icon_name') ?? 'book-open'),
      icon_theme: String(fd.get('icon_theme') ?? 'emerald'),
      sort_order: fd.get('sort_order') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, { error: 'Lengkapi nama dan deskripsi program unggulan.' });
    }

    const payload = {
      title: parsed.data.title,
      description: parsed.data.description,
      icon_name: parsed.data.icon_name,
      icon_theme: parsed.data.icon_theme,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('programs').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('programs').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Program unggulan berhasil disimpan.' };
  },

  deleteProgram: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID program tidak ditemukan.' });
    const { error } = await locals.supabase.from('programs').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Program unggulan berhasil dihapus.' };
  },

  saveTestimonial: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = testimonialSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      author_name: String(fd.get('author_name') ?? ''),
      author_role: String(fd.get('author_role') ?? 'Orang Tua Siswa'),
      rating: fd.get('rating') ?? 5,
      content: String(fd.get('content') ?? ''),
      is_featured: fd.get('is_featured') === 'on',
      status: String(fd.get('status') ?? 'published')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Data testimoni belum lengkap atau tidak valid.' });
    }

    const payload = {
      author_name: parsed.data.author_name,
      author_role: parsed.data.author_role,
      rating: parsed.data.rating,
      content: parsed.data.content,
      is_featured: parsed.data.is_featured,
      status: parsed.data.status
    };

    const query = parsed.data.id
      ? locals.supabase.from('testimonials').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('testimonials').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Testimoni berhasil disimpan.' };
  },

  deleteTestimonial: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID testimoni tidak ditemukan.' });
    const { error } = await locals.supabase.from('testimonials').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Testimoni berhasil dihapus.' };
  }
};
