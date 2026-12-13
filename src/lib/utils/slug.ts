import type {
  Json,
  SchoolFacility,
  SchoolProfile,
  SchoolStat,
  SocialLinks
} from '#lib/types/database.types';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

// Extract YouTube video ID from watch, share, embed, or shorts URLs.
export function extractYouTubeVideoId(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] ?? '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] ?? '';
      }
    }

    if (!/^[A-Za-z0-9_-]{6,15}$/.test(videoId)) return null;
    return videoId;
  } catch {
    return null;
  }
}

// Convert watch, share, or shorts YouTube URLs into privacy-enhanced embed URLs.
export function toYouTubeEmbedUrl(rawUrl: string | null | undefined): string | null {
  const videoId = extractYouTubeVideoId(rawUrl);
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
}

type JsonObject = { [key: string]: Json | undefined };

function isJsonObject(value: Json): value is JsonObject {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function normalizeSchoolProfile(raw: Json | null | undefined): SchoolProfile {
  const empty: SchoolProfile = {
    vision: '',
    missions: [],
    npsn: '',
    accreditation: '',
    curriculum: '',
    facilities: [],
    show_principal_message: false
  };

  if (!raw || !isJsonObject(raw)) {
    return empty;
  }

  const missions = Array.isArray(raw.missions)
    ? raw.missions.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  const facilities: SchoolFacility[] = Array.isArray(raw.facilities)
    ? raw.facilities
        .filter(isJsonObject)
        .map((item) => ({
          title: typeof item.title === 'string' ? item.title : '',
          description: typeof item.description === 'string' ? item.description : '',
          image_url: typeof item.image_url === 'string' ? item.image_url : undefined
        }))
        .filter((item) => item.title.trim().length > 0)
    : [];

  return {
    vision: typeof raw.vision === 'string' ? raw.vision : '',
    missions,
    npsn: typeof raw.npsn === 'string' ? raw.npsn : '',
    accreditation: typeof raw.accreditation === 'string' ? raw.accreditation : '',
    curriculum: typeof raw.curriculum === 'string' ? raw.curriculum : '',
    facilities,
    show_principal_message: raw.show_principal_message === true
  };
}

export function normalizeSchoolStats(raw: Json | null | undefined): SchoolStat[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isJsonObject)
    .map((item) => ({
      label: typeof item.label === 'string' ? item.label.trim() : '',
      value: typeof item.value === 'string' ? item.value.trim() : '',
      icon: typeof item.icon === 'string' ? item.icon.trim() : 'users'
    }))
    .filter((item) => item.label.length > 0 && item.value.length > 0);
}

export function normalizeSocialLinks(raw: Json | null | undefined): SocialLinks {
  const empty: SocialLinks = { instagram: '', facebook: '', youtube: '', tiktok: '' };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return empty;
  const obj = raw as Record<string, unknown>;
  return {
    instagram: typeof obj.instagram === 'string' ? obj.instagram : '',
    facebook: typeof obj.facebook === 'string' ? obj.facebook : '',
    youtube: typeof obj.youtube === 'string' ? obj.youtube : '',
    tiktok: typeof obj.tiktok === 'string' ? obj.tiktok : ''
  };
}
