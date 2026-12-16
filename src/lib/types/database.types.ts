export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'admin' | 'editor' | 'verifier' | 'student';
export type StaffDepartment = 'pimpinan' | 'guru_kelas' | 'tahfidz' | 'staf';
export type DownloadCategory = 'spmb' | 'akademik' | 'edaran';
export type PublishStatus = 'draft' | 'published' | 'archived';
export type AgendaStatus = 'upcoming' | 'ongoing' | 'completed';
export type RegistrationStatus =
  | 'draft'
  | 'submitted'
  | 'pending_verification'
  | 'revision_needed'
  | 'verified'
  | 'accepted'
  | 'rejected';
export type DocumentStatus = 'pending_verification' | 'verified' | 'revision_needed' | 'rejected';
export type SelectionTrack = 'reguler' | 'prestasi' | 'afirmasi' | 'zonasi';
export type GalleryType = 'photo' | 'video';
export type IconTheme = 'emerald' | 'amber' | 'teal' | 'sky';
export type DocumentType =
  | 'kk'
  | 'akta_kelahiran'
  | 'pas_foto'
  | 'ijazah_skl'
  | 'rapor'
  | 'sertifikat_prestasi'
  | 'kip_pkh'
  | 'lainnya';

export type SchoolFacility = {
  title: string;
  description: string;
  image_url?: string;
};

export type SchoolProfile = {
  vision: string;
  missions: string[];
  npsn: string;
  accreditation: string;
  curriculum: string;
  facilities: SchoolFacility[];
  show_principal_message: boolean;
};

export type SchoolStat = {
  label: string;
  value: string;
  icon: string;
};

export type SocialLinks = {
  instagram: string;
  facebook: string;
  youtube: string;
  tiktok: string;
};

export type Profile = {
  id: string;
  full_name: string;
  username: string | null;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type SiteSettings = {
  id: number;
  school_name: string;
  tagline: string;
  logo_url: string | null;
  principal_name: string;
  principal_title: string;
  principal_photo_url: string | null;
  principal_quote: string;
  principal_message: string;
  address: string;
  email: string;
  phone: string;
  whatsapp_number: string;
  cta_eyebrow: string;
  cta_title: string;
  cta_subtitle: string;
  social_links: Json;
  school_profile: Json;
  stats: Json;
  updated_at: string;
};

export type HeroSlide = {
  id: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image_url: string;
  primary_cta_label: string | null;
  primary_cta_url: string | null;
  secondary_cta_label: string | null;
  secondary_cta_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type StaffMember = {
  id: string;
  full_name: string;
  role_title: string;
  department: StaffDepartment;
  photo_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PublicDownload = {
  id: string;
  title: string;
  category: DownloadCategory;
  file_url: string;
  file_name: string;
  file_size_bytes: number;
  published_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  status: PublishStatus;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Agenda = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  location: string | null;
  start_at: string;
  end_at: string | null;
  status: AgendaStatus;
  is_featured: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Program = {
  id: string;
  title: string;
  description: string;
  icon_name: string;
  icon_theme: IconTheme;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Achievement = {
  id: string;
  title: string;
  category: string;
  level: string;
  rank_badge: string;
  achieved_at: string;
  student_or_team: string | null;
  description: string | null;
  image_url: string | null;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
};

export type Extracurricular = {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  icon_theme: IconTheme;
  schedule: string | null;
  coach_name: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MediaGallery = {
  id: string;
  title: string;
  type: GalleryType;
  category: string;
  description: string | null;
  thumbnail_url: string | null;
  media_url: string | null;
  video_embed_url: string | null;
  album_images: Json;
  event_date: string | null;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
};

export type Testimonial = {
  id: string;
  author_name: string;
  author_role: string;
  avatar_url: string | null;
  rating: number;
  content: string;
  is_featured: boolean;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
};

export type MediaAsset = {
  id: string;
  file_name: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  file_size: number;
  alt_text: string | null;
  uploaded_by: string | null;
  created_at: string;
};

export type AcademicYear = {
  archived_at: string | null;
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  total_quota: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type RegistrationWave = {
  id: string;
  academic_year_id: string;
  name: string;
  description: string | null;
  start_at: string;
  end_at: string;
  quota: number;
  registration_fee: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Registration = {
  id: string;
  registration_number: string;
  user_id: string;
  wave_id: string;
  track: SelectionTrack;
  status: RegistrationStatus;
  full_name: string;
  nisn: string | null;
  nik: string | null;
  gender: 'L' | 'P' | null;
  birth_place: string | null;
  birth_date: string | null;
  religion: string | null;
  address: string | null;
  village: string | null;
  district: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  phone: string | null;
  parent_data: Json;
  previous_school: string | null;
  previous_school_npsn: string | null;
  graduation_year: number | null;
  average_score: number | null;
  submitted_at: string | null;
  verified_by: string | null;
  verified_at: string | null;
  verification_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type RegistrationDocument = {
  id: string;
  registration_id: string;
  doc_type: DocumentType;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  status: DocumentStatus;
  revision_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CorrectionUpload = Pick<RegistrationDocument, 'storage_path' | 'file_name' | 'file_size' | 'mime_type'>;

export type SpmbCorrection = {
  id: string;
  registration_id: string;
  version: number;
  fields: string[];
  documents: Record<string, string>;
  note: string;
  changes: Record<string, string>;
  uploads: Record<string, CorrectionUpload>;
  opened_by: string;
  opened_at: string;
  closed_by: string | null;
  closed_at: string | null;
  cancellation_reason: string | null;
};

export type RegistrationLog = {
  id: string;
  registration_id: string;
  from_status: RegistrationStatus | null;
  to_status: RegistrationStatus;
  note: string | null;
  changed_by: string | null;
  created_at: string;
};

export type RegistrationQrCard = {
  reg_no_hash: string;
  masked_name: string;
  wave_name: string;
  academic_year: string;
  track: SelectionTrack;
  status: RegistrationStatus;
  submitted_at: string | null;
  verified_at: string | null;
  updated_at: string;
};

type TableDef<Row extends Record<string, unknown>, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: TableDef<
        Profile,
        {
          id: string;
          full_name?: string;
          username?: string | null;
          email: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        },
        Partial<Omit<Profile, 'id'>>
      >;
      site_settings: TableDef<SiteSettings, Partial<SiteSettings> & { id?: number }, Partial<SiteSettings>>;
      hero_slides: TableDef<
        HeroSlide,
        {
          id?: string;
          eyebrow?: string | null;
          title: string;
          subtitle?: string | null;
          image_url: string;
          primary_cta_label?: string | null;
          primary_cta_url?: string | null;
          secondary_cta_label?: string | null;
          secondary_cta_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
        },
        Partial<Omit<HeroSlide, 'id'>>
      >;
      staff_members: TableDef<
        StaffMember,
        {
          id?: string;
          full_name: string;
          role_title: string;
          department?: StaffDepartment;
          photo_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
        },
        Partial<Omit<StaffMember, 'id'>>
      >;
      public_downloads: TableDef<
        PublicDownload,
        {
          id?: string;
          title: string;
          category?: DownloadCategory;
          file_url: string;
          file_name: string;
          file_size_bytes: number;
          published_at?: string;
          is_active?: boolean;
        },
        Partial<Omit<PublicDownload, 'id'>>
      >;
      posts: TableDef<
        Post,
        {
          id?: string;
          title: string;
          slug: string;
          category?: string;
          excerpt?: string | null;
          content?: string;
          cover_image_url?: string | null;
          status?: PublishStatus;
          author_id?: string | null;
          published_at?: string | null;
        },
        Partial<Omit<Post, 'id'>>
      >;
      agendas: TableDef<
        Agenda,
        {
          id?: string;
          title: string;
          slug: string;
          description?: string | null;
          location?: string | null;
          start_at: string;
          end_at?: string | null;
          status?: AgendaStatus;
          is_featured?: boolean;
          created_by?: string | null;
        },
        Partial<Omit<Agenda, 'id'>>
      >;
      programs: TableDef<
        Program,
        {
          id?: string;
          title: string;
          description: string;
          icon_name?: string;
          icon_theme?: IconTheme;
          sort_order?: number;
          is_active?: boolean;
        },
        Partial<Omit<Program, 'id'>>
      >;
      achievements: TableDef<
        Achievement,
        {
          id?: string;
          title: string;
          category?: string;
          level?: string;
          rank_badge?: string;
          achieved_at?: string;
          student_or_team?: string | null;
          description?: string | null;
          image_url?: string | null;
          status?: PublishStatus;
        },
        Partial<Omit<Achievement, 'id'>>
      >;
      extracurriculars: TableDef<
        Extracurricular,
        {
          id?: string;
          name: string;
          slug: string;
          icon_name?: string;
          icon_theme?: IconTheme;
          schedule?: string | null;
          coach_name?: string | null;
          description?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
        },
        Partial<Omit<Extracurricular, 'id'>>
      >;
      media_galleries: TableDef<
        MediaGallery,
        {
          id?: string;
          title: string;
          type?: GalleryType;
          category?: string;
          description?: string | null;
          thumbnail_url?: string | null;
          media_url?: string | null;
          video_embed_url?: string | null;
          album_images?: Json;
          event_date?: string | null;
          status?: PublishStatus;
        },
        Partial<Omit<MediaGallery, 'id'>>
      >;
      testimonials: TableDef<
        Testimonial,
        {
          id?: string;
          author_name: string;
          author_role?: string;
          avatar_url?: string | null;
          rating?: number;
          content: string;
          is_featured?: boolean;
          status?: PublishStatus;
        },
        Partial<Omit<Testimonial, 'id'>>
      >;
      media_assets: TableDef<
        MediaAsset,
        {
          id?: string;
          file_name: string;
          storage_path: string;
          public_url: string;
          mime_type: string;
          file_size: number;
          alt_text?: string | null;
          uploaded_by?: string | null;
        },
        Partial<Omit<MediaAsset, 'id'>>
      >;
      academic_years: TableDef<
        AcademicYear,
        {
          id?: string;
          name: string;
          start_date: string;
          end_date: string;
          total_quota: number;
          is_active?: boolean;
        },
        Partial<Omit<AcademicYear, 'id'>>
      >;
      registration_waves: TableDef<
        RegistrationWave,
        {
          id?: string;
          academic_year_id: string;
          name: string;
          description?: string | null;
          start_at: string;
          end_at: string;
          quota: number;
          registration_fee?: number;
          is_active?: boolean;
        },
        Partial<Omit<RegistrationWave, 'id'>>
      >;
      registrations: TableDef<
        Registration,
        Partial<Omit<Registration, 'user_id' | 'wave_id' | 'full_name'>> & {
          user_id: string;
          wave_id: string;
          full_name: string;
        },
        Partial<Omit<Registration, 'id'>>
      >;
      spmb_corrections: TableDef<SpmbCorrection, never, never>;
      registration_documents: TableDef<
        RegistrationDocument,
        Partial<
          Omit<
            RegistrationDocument,
            'registration_id' | 'doc_type' | 'file_name' | 'storage_path' | 'mime_type' | 'file_size'
          >
        > & {
          registration_id: string;
          doc_type: DocumentType;
          file_name: string;
          storage_path: string;
          mime_type: string;
          file_size: number;
        },
        Partial<Omit<RegistrationDocument, 'id'>>
      >;
      registration_logs: TableDef<
        RegistrationLog,
        {
          id?: string;
          registration_id: string;
          from_status?: RegistrationStatus | null;
          to_status: RegistrationStatus;
          note?: string | null;
          changed_by?: string | null;
        },
        Partial<Omit<RegistrationLog, 'id'>>
      >;
      registration_qr_cards: TableDef<RegistrationQrCard, never, never>;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      published_post_categories: {
        Args: Record<never, never>;
        Returns: { category: string }[];
      };
      apply_spmb_correction: {
        Args: { reg_id: string; action: string; expected_version: number; payload: Json };
        Returns: number;
      };
      save_spmb_year: { Args: { payload: Json }; Returns: string };
      create_spmb_wave: { Args: { payload: Json }; Returns: string };
      spmb_availability: {
        Args: Record<never, never>;
        Returns: {
          activeYear: AcademicYear | null;
          waves: (RegistrationWave & { usedQuota: number; remainingQuota: number; isOpen: boolean })[];
        };
      };
      spmb_wave_counts: {
        Args: Record<never, never>;
        Returns: { wave_id: string; used: number; has_registrations: boolean; is_open: boolean }[];
      };
    };
    Enums: {
      user_role: UserRole;
      staff_department: StaffDepartment;
      download_category: DownloadCategory;
      publish_status: PublishStatus;
      agenda_status: AgendaStatus;
      registration_status: RegistrationStatus;
      document_status: DocumentStatus;
      selection_track: SelectionTrack;
      gallery_type: GalleryType;
      document_type: DocumentType;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
