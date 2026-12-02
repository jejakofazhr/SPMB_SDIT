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
};

export type Profile = {
  id: string;
  full_name: string;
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

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          full_name?: string;
          email: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: SiteSettings;
        Insert: Partial<SiteSettings> & { id?: number };
        Update: Partial<SiteSettings>;
        Relationships: [];
      };
      staff_members: {
        Row: StaffMember;
        Insert: Omit<StaffMember, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<StaffMember, 'id'>>;
        Relationships: [];
      };
      public_downloads: {
        Row: PublicDownload;
        Insert: Omit<PublicDownload, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<PublicDownload, 'id'>>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: UserRole;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_cms_staff: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_spmb_staff: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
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
