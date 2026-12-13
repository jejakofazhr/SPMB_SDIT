-- Incremental Milestone 3-4 schema sync matching live Supabase migrations:
-- 1. bootstrap_initial_admin_email
-- 2. allow_student_delete_draft_docs
-- 3. replace_qr_rpc_with_hashed_projection

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  assigned_role public.user_role := 'student'::public.user_role;
BEGIN
  IF LOWER(NEW.email) = 'somakaton25@gmail.com' THEN
    assigned_role := 'admin'::public.user_role;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    assigned_role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

ALTER POLICY "reg_docs_delete"
  ON public.registration_documents
  USING (
    (SELECT private.is_spmb_staff())
    OR EXISTS (
      SELECT 1
      FROM public.registrations r
      WHERE r.id = registration_documents.registration_id
        AND r.user_id = (SELECT auth.uid())
        AND r.status = 'draft'::public.registration_status
    )
  );

CREATE TABLE IF NOT EXISTS public.registration_qr_cards (
  reg_no_hash TEXT PRIMARY KEY,
  masked_name TEXT NOT NULL,
  wave_name TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  track public.selection_track NOT NULL,
  status public.registration_status NOT NULL,
  submitted_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION private.mask_student_name(raw_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT COALESCE(
    string_agg(
      CASE
        WHEN length(word) <= 1 THEN word || '***'
        ELSE left(word, 1) || '***'
      END,
      ' '
    ),
    '***'
  )
  FROM regexp_split_to_table(trim(COALESCE(raw_name, '')), '\s+') AS word
  WHERE word <> '';
$$;

CREATE OR REPLACE FUNCTION private.hash_registration_number(reg_no TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT encode(sha256(convert_to(upper(trim(COALESCE(reg_no, ''))), 'UTF8')), 'hex');
$$;

CREATE OR REPLACE FUNCTION private.sync_registration_qr_card()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_wave_name TEXT;
  v_academic_year TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.registration_qr_cards
    WHERE reg_no_hash = private.hash_registration_number(OLD.registration_number);
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.registration_number IS DISTINCT FROM NEW.registration_number THEN
    DELETE FROM public.registration_qr_cards
    WHERE reg_no_hash = private.hash_registration_number(OLD.registration_number);
  END IF;

  IF NEW.status = 'draft'::public.registration_status THEN
    DELETE FROM public.registration_qr_cards
    WHERE reg_no_hash = private.hash_registration_number(NEW.registration_number);
    RETURN NEW;
  END IF;

  SELECT w.name, ay.name
  INTO v_wave_name, v_academic_year
  FROM public.registration_waves w
  JOIN public.academic_years ay ON ay.id = w.academic_year_id
  WHERE w.id = NEW.wave_id;

  INSERT INTO public.registration_qr_cards (
    reg_no_hash,
    masked_name,
    wave_name,
    academic_year,
    track,
    status,
    submitted_at,
    verified_at,
    updated_at
  )
  VALUES (
    private.hash_registration_number(NEW.registration_number),
    private.mask_student_name(NEW.full_name),
    COALESCE(v_wave_name, '-'),
    COALESCE(v_academic_year, '-'),
    NEW.track,
    NEW.status,
    NEW.submitted_at,
    NEW.verified_at,
    NOW()
  )
  ON CONFLICT (reg_no_hash) DO UPDATE SET
    masked_name = EXCLUDED.masked_name,
    wave_name = EXCLUDED.wave_name,
    academic_year = EXCLUDED.academic_year,
    track = EXCLUDED.track,
    status = EXCLUDED.status,
    submitted_at = EXCLUDED.submitted_at,
    verified_at = EXCLUDED.verified_at,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_registration_qr_card ON public.registrations;
CREATE TRIGGER trg_sync_registration_qr_card
AFTER INSERT OR UPDATE OR DELETE ON public.registrations
FOR EACH ROW
EXECUTE FUNCTION private.sync_registration_qr_card();

ALTER TABLE public.registration_qr_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qr_cards_select_anon" ON public.registration_qr_cards;
CREATE POLICY "qr_cards_select_anon"
  ON public.registration_qr_cards
  FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "qr_cards_select_authenticated" ON public.registration_qr_cards;
CREATE POLICY "qr_cards_select_authenticated"
  ON public.registration_qr_cards
  FOR SELECT
  TO authenticated
  USING (true);
