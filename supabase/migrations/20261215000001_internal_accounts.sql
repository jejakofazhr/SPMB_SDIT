BEGIN;

ALTER TABLE public.profiles ADD COLUMN username text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_internal_username_check CHECK (
  username IS NULL OR (username ~ '^[a-z0-9._-]{3,32}$' AND role IN ('admin', 'editor', 'verifier'))
);
CREATE UNIQUE INDEX profiles_username_unique ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF lower(NEW.email) LIKE '%@akun.sdit.invalid' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    'student'::public.user_role
  );
  RETURN NEW;
END;
$$;

CREATE FUNCTION private.handle_internal_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  account auth.users%ROWTYPE;
  internal_username text;
  internal_role text;
BEGIN
  -- Supabase Auth writes custom admin app metadata after the insert, in the same transaction.
  SELECT * INTO STRICT account FROM auth.users WHERE id = NEW.id;
  internal_username := lower(account.raw_app_meta_data->>'internal_username');
  internal_role := account.raw_app_meta_data->>'internal_role';

  IF internal_username IS NULL OR internal_username !~ '^[a-z0-9._-]{3,32}$'
    OR internal_role IS NULL OR internal_role NOT IN ('admin', 'editor', 'verifier')
    OR account.email IS DISTINCT FROM encode(convert_to(internal_username, 'UTF8'), 'hex') || '@akun.sdit.invalid'
  THEN
    RAISE EXCEPTION 'Data akun internal tidak valid.';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role, username)
  VALUES (account.id, COALESCE(account.raw_user_meta_data->>'full_name', internal_username),
    account.email, internal_role::public.user_role, internal_username);
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_internal_user() FROM PUBLIC;

CREATE CONSTRAINT TRIGGER on_auth_internal_user_created
AFTER INSERT ON auth.users DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW WHEN (lower(NEW.email) LIKE '%@akun.sdit.invalid')
EXECUTE FUNCTION private.handle_internal_user();

CREATE OR REPLACE FUNCTION private.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.username IS DISTINCT FROM OLD.username THEN
    RAISE EXCEPTION 'Username akun tidak dapat diubah.';
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role AND auth.uid() IS NOT NULL AND NOT private.is_admin() THEN
    RAISE EXCEPTION 'Hanya admin yang diperbolehkan mengubah role pengguna.';
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
