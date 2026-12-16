create function public.create_spmb_wave(payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  year_id uuid;
  wave_id uuid;
  opens_at timestamptz := (payload->>'start_at')::timestamptz;
  opening_date date := (opens_at at time zone 'Asia/Jakarta')::date;
  start_year int := extract(year from opening_date - interval '6 months');
  year_name text;
  wave_name text := btrim(payload->>'name');
  wave_quota int := (payload->>'quota')::int;
begin
  if not private.is_admin() then raise exception 'Hanya admin yang dapat membuat gelombang.'; end if;
  if wave_name is null or length(wave_name) not between 2 and 80
    or wave_quota is null or wave_quota not between 1 and 5000
    or length(payload->>'description') > 400 or opens_at is null then
    raise exception 'Periksa data gelombang pendaftaran.';
  end if;

  -- Serialize the active-year lookup with other creations and any year changes.
  perform pg_advisory_xact_lock(hashtextextended('public.save_spmb_year',0));
  select id into year_id from public.academic_years where is_active;
  if year_id is null then
    -- A fresh installation can accept a wave immediately. Keep existing periods intact.
    loop
      year_name := format('%s/%s', start_year, start_year + 1);
      exit when not exists (select from public.academic_years where name=year_name);
      start_year := start_year + 1;
    end loop;
    year_id := public.save_spmb_year(jsonb_build_object(
      'name', year_name,
      'start_date', make_date(start_year, 7, 1),
      'end_date', make_date(start_year + 1, 6, 30),
      'total_quota', 5000,
      'is_active', true
    ));
  end if;

  insert into public.registration_waves(
    academic_year_id, name, description, start_at, end_at, quota, registration_fee, is_active
  ) values (
    year_id, wave_name, nullif(btrim(payload->>'description'), ''), opens_at,
    (payload->>'end_at')::timestamptz, wave_quota, 0, (payload->>'is_active')::boolean
  ) returning id into wave_id;
  return wave_id;
end;
$$;

revoke all on function public.create_spmb_wave(jsonb) from public, anon;
grant execute on function public.create_spmb_wave(jsonb) to authenticated;
