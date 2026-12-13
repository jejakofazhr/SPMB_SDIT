import { getActiveWaveContext } from '#lib/server/services/spmb.service';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AcademicYear,
  Achievement,
  Agenda,
  Database,
  Extracurricular,
  HeroSlide,
  MediaGallery,
  Post,
  Program,
  PublicDownload,
  RegistrationWave,
  SchoolProfile,
  SchoolStat,
  SiteSettings,
  SocialLinks,
  StaffMember,
  Testimonial
} from '#lib/types/database.types';
import { SCHOOL_IDENTITY } from '#lib/config/navigation';
import {
  normalizeSchoolProfile,
  normalizeSchoolStats,
  normalizeSocialLinks
} from '#lib/utils/slug';

export interface ResolvedSiteSettings {
  raw: SiteSettings | null;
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

export function resolveSiteSettings(row: SiteSettings | null): ResolvedSiteSettings {
  const schoolProfile = normalizeSchoolProfile(row?.school_profile);
  return {
    raw: row,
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

export async function getSiteSettings(
  supabase: SupabaseClient<Database> | null
): Promise<ResolvedSiteSettings> {
  if (!supabase) return resolveSiteSettings(null);
  const { data } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();
  return resolveSiteSettings(data ?? null);
}

export interface HomePageData {
  heroSlides: HeroSlide[];
  posts: Post[];
  agendas: Agenda[];
  programs: Program[];
  achievements: Achievement[];
  extracurriculars: Extracurricular[];
  galleries: MediaGallery[];
  testimonials: Testimonial[];
  activeYear: AcademicYear | null;
  activeWave: RegistrationWave | null;
}

export async function getHomePageData(
  supabase: SupabaseClient<Database> | null
): Promise<HomePageData> {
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

  const [
    heroRes,
    postsRes,
    agendasRes,
    programsRes,
    achievementsRes,
    ekskulRes,
    galleriesRes,
    testimonialsRes,
    waveContext
  ] = await Promise.all([
    supabase
      .from('hero_slides')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('posts')
      .select('*')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(3),
    supabase
      .from('agendas')
      .select('*')
      .in('status', ['upcoming', 'ongoing'])
      .order('start_at', { ascending: true })
      .limit(4),
    supabase
      .from('programs')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(6),
    supabase
      .from('achievements')
      .select('*')
      .eq('status', 'published')
      .order('achieved_at', { ascending: false })
      .limit(4),
    supabase
      .from('extracurriculars')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(6),
    supabase
      .from('media_galleries')
      .select('*')
      .eq('status', 'published')
      .order('event_date', { ascending: false })
      .limit(8),
    supabase
      .from('testimonials')
      .select('*')
      .eq('status', 'published')
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .limit(3),
    getActiveWaveContext(supabase)
  ]);

  return {
    heroSlides: heroRes.data ?? [],
    posts: postsRes.data ?? [],
    agendas: agendasRes.data ?? [],
    programs: programsRes.data ?? [],
    achievements: achievementsRes.data ?? [],
    extracurriculars: ekskulRes.data ?? [],
    galleries: galleriesRes.data ?? [],
    testimonials: testimonialsRes.data ?? [],
    activeYear: waveContext.activeYear,
    activeWave: waveContext.waves[0] ?? null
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
