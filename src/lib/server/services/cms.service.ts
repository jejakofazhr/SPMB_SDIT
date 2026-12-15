import { getActiveWaveContext } from '#lib/server/services/spmb.service';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Achievement,
  Agenda,
  Database,
  Extracurricular,
  MediaGallery,
  PublicDownload,
  SchoolProfile,
  SchoolStat,
  SiteSettings,
  SocialLinks,
  StaffMember
} from '#lib/types/database.types';
import { SCHOOL_IDENTITY } from '#lib/config/navigation';
import {
  normalizeSchoolProfile,
  normalizeSchoolStats,
  normalizeSocialLinks
} from '#lib/utils/slug';

export interface ResolvedSiteSettings {
  schoolName: string;
  tagline: string;
  logoUrl: string | null;
  principalName: string;
  principalTitle: string;
  principalPhotoUrl: string | null;
  principalQuote: string;
  principalMessage: string;
  showPrincipalMessage: boolean;
  address: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaSubtitle: string;
  socialLinks: SocialLinks;
  schoolProfile: SchoolProfile;
  stats: SchoolStat[];
}

export function resolveSiteSettings(row: Partial<SiteSettings> | null): ResolvedSiteSettings {
  const schoolProfile = normalizeSchoolProfile(row?.school_profile);
  return {
    schoolName: row?.school_name?.trim() || 'SDIT Insan Mulia Banyumas',
    tagline: row?.tagline?.trim() || '',
    logoUrl: row?.logo_url || SCHOOL_IDENTITY.logoUrl,
    principalName: row?.principal_name?.trim() || '',
    principalTitle: row?.principal_title?.trim() || 'Kepala Sekolah',
    principalPhotoUrl: row?.principal_photo_url || null,
    principalQuote: row?.principal_quote?.trim() || '',
    principalMessage: row?.principal_message?.trim() || '',
    showPrincipalMessage: schoolProfile.show_principal_message,
    address: row?.address?.trim() || '',
    email: row?.email?.trim() || '',
    phone: row?.phone?.trim() || '',
    whatsappNumber: row?.whatsapp_number?.trim() || '',
    ctaEyebrow: row?.cta_eyebrow?.trim() || 'SPMB DARING',
    ctaTitle: row?.cta_title?.trim() || 'Penerimaan Murid Baru SDIT Insan Mulia Banyumas',
    ctaSubtitle: row?.cta_subtitle?.trim() || '',
    socialLinks: normalizeSocialLinks(row?.social_links),
    schoolProfile,
    stats: normalizeSchoolStats(row?.stats)
  };
}

const navigationSettings = 'school_name,tagline,logo_url,address,email,phone,whatsapp_number,social_links';

export async function getSiteSettings(
  supabase: SupabaseClient<Database> | null,
  scope: 'all' | 'home' | 'profile' | 'navigation' = 'all'
): Promise<ResolvedSiteSettings> {
  if (!supabase) return resolveSiteSettings(null);
  const columns = {
    all: '*',
    home: `${navigationSettings},principal_name,principal_title,principal_photo_url,principal_quote,principal_message,cta_eyebrow,cta_title,cta_subtitle,stats,show_principal_message:school_profile->show_principal_message`,
    profile: `${navigationSettings},school_profile`,
    navigation: navigationSettings
  } as const;
  const { data } = await supabase.from('site_settings').select(columns[scope]).eq('id', 1)
    .maybeSingle().overrideTypes<Partial<SiteSettings> & { show_principal_message?: boolean }, { merge: false }>();
  if (data && scope === 'home') {
    return resolveSiteSettings({ ...data, school_profile: { show_principal_message: data.show_principal_message } });
  }
  return resolveSiteSettings(data ?? null);
}

export const POST_CARD_COLUMNS = 'slug,title,excerpt,cover_image_url,category,published_at';

export async function getHomePageData(
  supabase: SupabaseClient<Database> | null
) {
  if (!supabase) {
    return {
      heroSlides: [],
      posts: [],
      agendas: [],
      programs: [],
      achievements: [],
      extracurriculars: [],
      galleries: [],
      testimonials: [],
      activeYear: null,
      activeWave: null
    };
  }

  const hero = supabase.from('hero_slides')
    .select('id,eyebrow,title,subtitle,image_url,primary_cta_label,primary_cta_url,secondary_cta_label,secondary_cta_url')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .then(async ({ data }) => {
      const slides = data ?? [];
      const availability = slides.length === 0 ? await getActiveWaveContext(supabase) : null;
      return { slides, availability };
    });

  const [
    { slides, availability },
    postsRes,
    agendasRes,
    programsRes,
    achievementsRes,
    ekskulRes,
    galleriesRes,
    testimonialsRes
  ] = await Promise.all([
    hero,
    supabase
      .from('posts')
      .select(POST_CARD_COLUMNS)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(3),
    supabase
      .from('agendas')
      .select('title,status,start_at,location')
      .in('status', ['upcoming', 'ongoing'])
      .order('start_at', { ascending: true })
      .limit(4),
    supabase
      .from('programs')
      .select('title,description,icon_theme')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(6),
    supabase
      .from('achievements')
      .select('title,image_url,rank_badge,level,student_or_team,achieved_at')
      .eq('status', 'published')
      .order('achieved_at', { ascending: false })
      .limit(4),
    supabase
      .from('extracurriculars')
      .select('name,icon_theme,schedule,coach_name')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(6),
    supabase
      .from('media_galleries')
      .select('type,media_url,thumbnail_url,video_embed_url,title,category,description')
      .eq('status', 'published')
      .order('event_date', { ascending: false })
      .limit(8),
    supabase
      .from('testimonials')
      .select('rating,content,author_name,author_role')
      .eq('status', 'published')
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .limit(3)
  ]);

  const year = availability?.activeYear;
  const wave = availability?.waves[0];
  return {
    heroSlides: slides,
    posts: postsRes.data ?? [],
    agendas: agendasRes.data ?? [],
    programs: programsRes.data ?? [],
    achievements: achievementsRes.data ?? [],
    extracurriculars: ekskulRes.data ?? [],
    galleries: galleriesRes.data ?? [],
    testimonials: testimonialsRes.data ?? [],
    activeYear: year ? { name: year.name } : null,
    activeWave: wave ? { name: wave.name, quota: wave.quota } : null
  };
}

export async function getActiveStaffMembers(
  supabase: SupabaseClient<Database> | null
): Promise<StaffMember[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('staff_members')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('full_name', { ascending: true });
  return data ?? [];
}

export async function getActiveDownloads(
  supabase: SupabaseClient<Database> | null
): Promise<PublicDownload[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('public_downloads')
    .select('*')
    .eq('is_active', true)
    .order('published_at', { ascending: false });
  return data ?? [];
}

export interface AdminOverviewCounts {
  publishedPosts: number;
  upcomingAgendas: number;
  activeStaff: number;
  activeDownloads: number;
  publishedGalleries: number;
  totalRegistrations: number;
}

export async function getAdminOverviewCounts(
  supabase: SupabaseClient<Database> | null,
  waveIds: string[]
): Promise<AdminOverviewCounts> {
  if (!supabase) {
    return {
      publishedPosts: 0,
      upcomingAgendas: 0,
      activeStaff: 0,
      activeDownloads: 0,
      publishedGalleries: 0,
      totalRegistrations: 0
    };
  }

  const [posts, agendas, staff, downloads, galleries, registrations] = await Promise.all([
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    supabase
      .from('agendas')
      .select('id', { count: 'exact', head: true })
      .in('status', ['upcoming', 'ongoing']),
    supabase
      .from('staff_members')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('public_downloads')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('media_galleries')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    waveIds.length
      ? supabase.from('registrations').select('id', { count: 'exact', head: true }).in('wave_id', waveIds)
      : { count: 0 }
  ]);

  return {
    publishedPosts: posts.count ?? 0,
    upcomingAgendas: agendas.count ?? 0,
    activeStaff: staff.count ?? 0,
    activeDownloads: downloads.count ?? 0,
    publishedGalleries: galleries.count ?? 0,
    totalRegistrations: registrations.count ?? 0
  };
}
