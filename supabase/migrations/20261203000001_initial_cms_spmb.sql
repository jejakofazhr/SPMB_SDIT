-- Initial Supabase PostgreSQL schema for SDIT Insan Mulia Banyumas CMS and SPMB.
-- Execute in Supabase SQL Editor or via Supabase CLI migrations.

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('admin', 'editor', 'verifier', 'student');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.staff_department AS ENUM ('pimpinan', 'guru_kelas', 'tahfidz', 'staf');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.download_category AS ENUM ('spmb', 'akademik', 'edaran');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.publish_status AS ENUM ('draft', 'published', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.agenda_status AS ENUM ('upcoming', 'ongoing', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.registration_status AS ENUM (
    'draft',
    'submitted',
    'pending_verification',
    'revision_needed',
    'verified',
    'accepted',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.document_status AS ENUM (
    'pending_verification',
    'verified',
    'revision_needed',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.selection_track AS ENUM ('reguler', 'prestasi', 'afirmasi', 'zonasi');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.gallery_type AS ENUM ('photo', 'video');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.document_type AS ENUM (
    'kk',
    'akta_kelahiran',
    'pas_foto',
    'ijazah_skl',
    'rapor',
    'sertifikat_prestasi',
    'kip_pkh',
    'lainnya'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  TEXT NOT NULL DEFAULT '',
  email      TEXT NOT NULL,
  phone      TEXT,
  avatar_url TEXT,
  role       public.user_role NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Singleton row enforced by id = 1 check constraint.
CREATE TABLE IF NOT EXISTS public.site_settings (
  id                  SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  school_name         TEXT NOT NULL DEFAULT 'SDIT Insan Mulia Banyumas',
  tagline             TEXT NOT NULL DEFAULT '',
  logo_url            TEXT,
  principal_name      TEXT NOT NULL DEFAULT '',
  principal_title     TEXT NOT NULL DEFAULT 'Kepala Sekolah',
  principal_photo_url TEXT,
  principal_quote     TEXT NOT NULL DEFAULT '',
  principal_message   TEXT NOT NULL DEFAULT '',
  address             TEXT NOT NULL DEFAULT '',
  email               TEXT NOT NULL DEFAULT '',
  phone               TEXT NOT NULL DEFAULT '',
  whatsapp_number     TEXT NOT NULL DEFAULT '',
  cta_eyebrow         TEXT NOT NULL DEFAULT 'SPMB DARING',
  cta_title           TEXT NOT NULL DEFAULT 'Penerimaan Murid Baru SDIT Insan Mulia Banyumas',
  cta_subtitle        TEXT NOT NULL DEFAULT '',
  social_links        JSONB NOT NULL DEFAULT '{"instagram":"","facebook":"","youtube":"","tiktok":""}'::JSONB,
  school_profile      JSONB NOT NULL DEFAULT '{"vision":"","missions":[],"npsn":"","accreditation":"","curriculum":"","facilities":[]}'::JSONB,
  stats               JSONB NOT NULL DEFAULT '[]'::JSONB,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hero_slides (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eyebrow             TEXT,
  title               TEXT NOT NULL,
  subtitle            TEXT,
  image_url           TEXT NOT NULL,
  primary_cta_label   TEXT,
  primary_cta_url     TEXT,
  secondary_cta_label TEXT,
  secondary_cta_url   TEXT,
  sort_order          INTEGER NOT NULL DEFAULT 0,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name  TEXT NOT NULL,
  role_title TEXT NOT NULL,
  department public.staff_department NOT NULL DEFAULT 'guru_kelas',
  photo_url  TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.public_downloads (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  category        public.download_category NOT NULL DEFAULT 'spmb',
  file_url        TEXT NOT NULL,
  file_name       TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes >= 0),
  published_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.posts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  category        TEXT NOT NULL DEFAULT 'Berita',
  excerpt         TEXT,
  content         TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  status          public.publish_status NOT NULL DEFAULT 'draft',
  author_id       UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.agendas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  location    TEXT,
  start_at    TIMESTAMPTZ NOT NULL,
  end_at      TIMESTAMPTZ,
  status      public.agenda_status NOT NULL DEFAULT 'upcoming',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_by  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_agenda_dates CHECK (end_at IS NULL OR end_at >= start_at)
);

CREATE TABLE IF NOT EXISTS public.programs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_name   TEXT NOT NULL DEFAULT 'book-open',
  icon_theme  TEXT NOT NULL DEFAULT 'emerald' CHECK (icon_theme IN ('emerald', 'amber', 'teal', 'sky')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.achievements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  category        TEXT NOT NULL DEFAULT 'Akademik',
  level           TEXT NOT NULL DEFAULT 'Kabupaten',
  rank_badge      TEXT NOT NULL DEFAULT 'Juara 1',
  achieved_at     DATE NOT NULL DEFAULT CURRENT_DATE,
  student_or_team TEXT,
  description     TEXT,
  image_url       TEXT,
  status          public.publish_status NOT NULL DEFAULT 'published',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.extracurriculars (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  icon_name   TEXT NOT NULL DEFAULT 'trophy',
  icon_theme  TEXT NOT NULL DEFAULT 'emerald' CHECK (icon_theme IN ('emerald', 'amber', 'teal', 'sky')),
  schedule    TEXT,
  coach_name  TEXT,
  description TEXT,
  image_url   TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.media_galleries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  type            public.gallery_type NOT NULL DEFAULT 'photo',
  category        TEXT NOT NULL DEFAULT 'Kegiatan',
  description     TEXT,
  thumbnail_url   TEXT,
  media_url       TEXT,
  video_embed_url TEXT,
  album_images    JSONB NOT NULL DEFAULT '[]'::JSONB,
  event_date      DATE DEFAULT CURRENT_DATE,
  status          public.publish_status NOT NULL DEFAULT 'published',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'Orang Tua Siswa',
  avatar_url  TEXT,
  rating      SMALLINT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  content     TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT TRUE,
  status      public.publish_status NOT NULL DEFAULT 'published',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.media_assets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name    TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  public_url   TEXT NOT NULL,
  mime_type    TEXT NOT NULL,
  file_size    BIGINT NOT NULL CHECK (file_size >= 0),
  alt_text     TEXT,
  uploaded_by  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.academic_years (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  total_quota INTEGER NOT NULL CHECK (total_quota > 0),
  is_active   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_academic_year_dates CHECK (end_date > start_date)
);

-- Allow at most one active academic year at any time.
CREATE UNIQUE INDEX IF NOT EXISTS uq_academic_years_single_active
  ON public.academic_years (is_active)
  WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS public.registration_waves (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  description      TEXT,
  start_at         TIMESTAMPTZ NOT NULL,
  end_at           TIMESTAMPTZ NOT NULL,
  quota            INTEGER NOT NULL CHECK (quota > 0),
  registration_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (registration_fee >= 0),
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_wave_dates CHECK (end_at > start_at),
  CONSTRAINT uq_wave_name_per_year UNIQUE (academic_year_id, name)
);

CREATE SEQUENCE IF NOT EXISTS public.registration_number_seq START 1 INCREMENT 1;

CREATE TABLE IF NOT EXISTS public.registrations (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number  TEXT NOT NULL UNIQUE,
  user_id              UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  wave_id              UUID NOT NULL REFERENCES public.registration_waves(id) ON DELETE RESTRICT,
  track                public.selection_track NOT NULL DEFAULT 'reguler',
  status               public.registration_status NOT NULL DEFAULT 'draft',
  full_name            TEXT NOT NULL,
  nisn                 TEXT,
  nik                  TEXT,
  gender               TEXT CHECK (gender IN ('L', 'P')),
  birth_place          TEXT,
  birth_date           DATE,
  religion             TEXT,
  address              TEXT,
  village              TEXT,
  district             TEXT,
  city                 TEXT,
  province             TEXT,
  postal_code          TEXT,
  phone                TEXT,
  parent_data          JSONB NOT NULL DEFAULT '{
    "father": {"name":"","nik":"","occupation":"","phone":"","income":""},
    "mother": {"name":"","nik":"","occupation":"","phone":"","income":""},
    "guardian": {"name":"","relation":"","occupation":"","phone":""}
  }'::JSONB,
  previous_school      TEXT,
  previous_school_npsn TEXT,
  graduation_year      SMALLINT,
  average_score        NUMERIC(5, 2) CHECK (average_score IS NULL OR average_score BETWEEN 0 AND 100),
  submitted_at         TIMESTAMPTZ,
  verified_by          UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at          TIMESTAMPTZ,
  verification_notes   TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_registration_user_wave UNIQUE (user_id, wave_id)
);

CREATE TABLE IF NOT EXISTS public.registration_documents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  doc_type        public.document_type NOT NULL,
  file_name       TEXT NOT NULL,
  storage_path    TEXT NOT NULL UNIQUE,
  mime_type       TEXT NOT NULL,
  file_size       BIGINT NOT NULL CHECK (file_size > 0),
  status          public.document_status NOT NULL DEFAULT 'pending_verification',
  revision_note   TEXT,
  reviewed_by     UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_document_type_per_registration UNIQUE (registration_id, doc_type)
);

CREATE TABLE IF NOT EXISTS public.registration_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  from_status     public.registration_status,
  to_status       public.registration_status NOT NULL,
  note            TEXT,
  changed_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_members_active_order ON public.staff_members (is_active, department, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_public_downloads_active_cat ON public.public_downloads (is_active, category, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_status_published ON public.posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_agendas_status_start ON public.agendas (status, start_at ASC);
CREATE INDEX IF NOT EXISTS idx_achievements_status_date ON public.achievements (status, achieved_at DESC);
CREATE INDEX IF NOT EXISTS idx_galleries_type_status ON public.media_galleries (type, status, event_date DESC);
CREATE INDEX IF NOT EXISTS idx_registrations_wave_status ON public.registrations (wave_id, status);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.registrations (user_id);
CREATE INDEX IF NOT EXISTS idx_registrations_nisn ON public.registrations (nisn);
CREATE INDEX IF NOT EXISTS idx_reg_docs_registration ON public.registration_documents (registration_id);
CREATE INDEX IF NOT EXISTS idx_reg_logs_registration ON public.registration_logs (registration_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'profiles', 'site_settings', 'hero_slides', 'staff_members', 'public_downloads',
    'posts', 'agendas', 'programs', 'achievements', 'extracurriculars',
    'media_galleries', 'testimonials', 'academic_years', 'registration_waves',
    'registrations', 'registration_documents'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- SECURITY DEFINER prevents RLS recursion when querying profiles inside policies.
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'admin', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_cms_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('admin', 'editor'), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_spmb_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('admin', 'verifier'), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Block non-admin callers from mutating their own role via Supabase client SDK.
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Hanya admin yang diperbolehkan mengubah role pengguna.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_escalation();

CREATE OR REPLACE FUNCTION public.assign_registration_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.registration_number IS NULL OR BTRIM(NEW.registration_number) = '' THEN
    NEW.registration_number :=
      'SPMB-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.registration_number_seq')::TEXT, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_registrations_number ON public.registrations;
CREATE TRIGGER trg_registrations_number
  BEFORE INSERT ON public.registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_registration_number();

CREATE OR REPLACE FUNCTION public.log_registration_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.registration_logs (registration_id, from_status, to_status, note, changed_by)
    VALUES (NEW.id, NULL, NEW.status, 'Pendaftaran dibuat', COALESCE(auth.uid(), NEW.user_id));
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.registration_logs (registration_id, from_status, to_status, note, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, NEW.verification_notes, auth.uid());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_registrations_status_log ON public.registrations;
CREATE TRIGGER trg_registrations_status_log
  AFTER INSERT OR UPDATE OF status ON public.registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.log_registration_status_change();

ALTER TABLE public.profiles               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_slides            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_downloads       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendas                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extracurriculars       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_galleries        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_waves     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_logs      ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_spmb_staff() OR public.is_cms_staff());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read" ON public.site_settings
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "site_settings_admin_all" ON public.site_settings;
CREATE POLICY "site_settings_admin_all" ON public.site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "site_settings_cms_update" ON public.site_settings;
CREATE POLICY "site_settings_cms_update" ON public.site_settings
  FOR UPDATE USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "hero_slides_public_read" ON public.hero_slides;
CREATE POLICY "hero_slides_public_read" ON public.hero_slides
  FOR SELECT USING (is_active = TRUE OR public.is_cms_staff());
DROP POLICY IF EXISTS "hero_slides_staff_write" ON public.hero_slides;
CREATE POLICY "hero_slides_staff_write" ON public.hero_slides
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "staff_members_public_read" ON public.staff_members;
CREATE POLICY "staff_members_public_read" ON public.staff_members
  FOR SELECT USING (is_active = TRUE OR public.is_cms_staff());
DROP POLICY IF EXISTS "staff_members_staff_write" ON public.staff_members;
CREATE POLICY "staff_members_staff_write" ON public.staff_members
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "public_downloads_public_read" ON public.public_downloads;
CREATE POLICY "public_downloads_public_read" ON public.public_downloads
  FOR SELECT USING (is_active = TRUE OR public.is_cms_staff());
DROP POLICY IF EXISTS "public_downloads_staff_write" ON public.public_downloads;
CREATE POLICY "public_downloads_staff_write" ON public.public_downloads
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "posts_public_read" ON public.posts;
CREATE POLICY "posts_public_read" ON public.posts
  FOR SELECT USING (status = 'published' OR public.is_cms_staff());
DROP POLICY IF EXISTS "posts_staff_write" ON public.posts;
CREATE POLICY "posts_staff_write" ON public.posts
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "agendas_public_read" ON public.agendas;
CREATE POLICY "agendas_public_read" ON public.agendas
  FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "agendas_staff_write" ON public.agendas;
CREATE POLICY "agendas_staff_write" ON public.agendas
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "programs_public_read" ON public.programs;
CREATE POLICY "programs_public_read" ON public.programs
  FOR SELECT USING (is_active = TRUE OR public.is_cms_staff());
DROP POLICY IF EXISTS "programs_staff_write" ON public.programs;
CREATE POLICY "programs_staff_write" ON public.programs
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "achievements_public_read" ON public.achievements;
CREATE POLICY "achievements_public_read" ON public.achievements
  FOR SELECT USING (status = 'published' OR public.is_cms_staff());
DROP POLICY IF EXISTS "achievements_staff_write" ON public.achievements;
CREATE POLICY "achievements_staff_write" ON public.achievements
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "extracurriculars_public_read" ON public.extracurriculars;
CREATE POLICY "extracurriculars_public_read" ON public.extracurriculars
  FOR SELECT USING (is_active = TRUE OR public.is_cms_staff());
DROP POLICY IF EXISTS "extracurriculars_staff_write" ON public.extracurriculars;
CREATE POLICY "extracurriculars_staff_write" ON public.extracurriculars
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "media_galleries_public_read" ON public.media_galleries;
CREATE POLICY "media_galleries_public_read" ON public.media_galleries
  FOR SELECT USING (status = 'published' OR public.is_cms_staff());
DROP POLICY IF EXISTS "media_galleries_staff_write" ON public.media_galleries;
CREATE POLICY "media_galleries_staff_write" ON public.media_galleries
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "testimonials_public_read" ON public.testimonials;
CREATE POLICY "testimonials_public_read" ON public.testimonials
  FOR SELECT USING (status = 'published' OR public.is_cms_staff());
DROP POLICY IF EXISTS "testimonials_staff_write" ON public.testimonials;
CREATE POLICY "testimonials_staff_write" ON public.testimonials
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "media_assets_staff_only" ON public.media_assets;
CREATE POLICY "media_assets_staff_only" ON public.media_assets
  FOR ALL USING (public.is_cms_staff()) WITH CHECK (public.is_cms_staff());

DROP POLICY IF EXISTS "academic_years_public_read" ON public.academic_years;
CREATE POLICY "academic_years_public_read" ON public.academic_years
  FOR SELECT USING (is_active = TRUE OR public.is_spmb_staff());
DROP POLICY IF EXISTS "academic_years_admin_write" ON public.academic_years;
CREATE POLICY "academic_years_admin_write" ON public.academic_years
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "registration_waves_public_read" ON public.registration_waves;
CREATE POLICY "registration_waves_public_read" ON public.registration_waves
  FOR SELECT USING (is_active = TRUE OR public.is_spmb_staff());
DROP POLICY IF EXISTS "registration_waves_admin_write" ON public.registration_waves;
CREATE POLICY "registration_waves_admin_write" ON public.registration_waves
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "registrations_select_own_or_staff" ON public.registrations;
CREATE POLICY "registrations_select_own_or_staff" ON public.registrations
  FOR SELECT USING (user_id = auth.uid() OR public.is_spmb_staff());

DROP POLICY IF EXISTS "registrations_insert_own" ON public.registrations;
CREATE POLICY "registrations_insert_own" ON public.registrations
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND status IN ('draft', 'submitted', 'pending_verification')
  );

-- Students may only edit their registration while it is in draft or revision_needed.
DROP POLICY IF EXISTS "registrations_update_own_editable" ON public.registrations;
CREATE POLICY "registrations_update_own_editable" ON public.registrations
  FOR UPDATE
  USING (
    user_id = auth.uid()
    AND status IN ('draft', 'revision_needed')
  )
  WITH CHECK (
    user_id = auth.uid()
    AND status IN ('draft', 'submitted', 'pending_verification')
  );

DROP POLICY IF EXISTS "registrations_staff_update" ON public.registrations;
CREATE POLICY "registrations_staff_update" ON public.registrations
  FOR UPDATE USING (public.is_spmb_staff()) WITH CHECK (public.is_spmb_staff());

DROP POLICY IF EXISTS "registrations_admin_delete" ON public.registrations;
CREATE POLICY "registrations_admin_delete" ON public.registrations
  FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "reg_docs_select_own_or_staff" ON public.registration_documents;
CREATE POLICY "reg_docs_select_own_or_staff" ON public.registration_documents
  FOR SELECT USING (
    public.is_spmb_staff()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = registration_documents.registration_id
        AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "reg_docs_student_insert_or_reupload" ON public.registration_documents;
CREATE POLICY "reg_docs_student_insert_or_reupload" ON public.registration_documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = registration_documents.registration_id
        AND r.user_id = auth.uid()
        AND r.status IN ('draft', 'revision_needed')
    )
  );

DROP POLICY IF EXISTS "reg_docs_student_update_editable" ON public.registration_documents;
CREATE POLICY "reg_docs_student_update_editable" ON public.registration_documents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = registration_documents.registration_id
        AND r.user_id = auth.uid()
        AND r.status IN ('draft', 'revision_needed')
    )
  )
  WITH CHECK (status = 'pending_verification');

DROP POLICY IF EXISTS "reg_docs_staff_review" ON public.registration_documents;
CREATE POLICY "reg_docs_staff_review" ON public.registration_documents
  FOR ALL USING (public.is_spmb_staff()) WITH CHECK (public.is_spmb_staff());

DROP POLICY IF EXISTS "reg_logs_select_own_or_staff" ON public.registration_logs;
CREATE POLICY "reg_logs_select_own_or_staff" ON public.registration_logs
  FOR SELECT USING (
    public.is_spmb_staff()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE r.id = registration_logs.registration_id
        AND r.user_id = auth.uid()
    )
  );

-- Public CMS bucket supports images and official school PDFs; private SPMB bucket requires Signed URLs.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'cms-public',
    'cms-public',
    TRUE,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf']
  ),
  (
    'spmb-private',
    'spmb-private',
    FALSE,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "cms_public_select_all" ON storage.objects;
CREATE POLICY "cms_public_select_all" ON storage.objects
  FOR SELECT USING (bucket_id = 'cms-public');

DROP POLICY IF EXISTS "cms_public_staff_insert" ON storage.objects;
CREATE POLICY "cms_public_staff_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'cms-public' AND public.is_cms_staff());

DROP POLICY IF EXISTS "cms_public_staff_update" ON storage.objects;
CREATE POLICY "cms_public_staff_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'cms-public' AND public.is_cms_staff());

DROP POLICY IF EXISTS "cms_public_staff_delete" ON storage.objects;
CREATE POLICY "cms_public_staff_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'cms-public' AND public.is_cms_staff());

-- Storage path convention for private SPMB documents: {auth.uid()}/{registration_id}/{doc_type}.{ext}
DROP POLICY IF EXISTS "spmb_private_select_owner_or_staff" ON storage.objects;
CREATE POLICY "spmb_private_select_owner_or_staff" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'spmb-private'
    AND (
      public.is_spmb_staff()
      OR (storage.foldername(name))[1] = auth.uid()::TEXT
    )
  );

DROP POLICY IF EXISTS "spmb_private_owner_insert" ON storage.objects;
CREATE POLICY "spmb_private_owner_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'spmb-private'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "spmb_private_owner_update" ON storage.objects;
CREATE POLICY "spmb_private_owner_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'spmb-private'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "spmb_private_owner_or_admin_delete" ON storage.objects;
CREATE POLICY "spmb_private_owner_or_admin_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'spmb-private'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::TEXT
    )
  );

INSERT INTO public.site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

COMMIT;
