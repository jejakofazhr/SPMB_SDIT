-- Legacy years with registrations are implicitly archived. No historical row is rewritten.
alter table public.academic_years add column archived_at timestamptz,
  add constraint spmb_archive_inactive check (not is_active or archived_at is null);

create function private.spmb_year_archived(year_id uuid) returns boolean
language sql security definer set search_path = '' as $$
  select y.archived_at is not null or (not y.is_active and exists (
    select from public.registration_waves w join public.registrations r on r.wave_id=w.id
    where w.academic_year_id=y.id
  )) from public.academic_years y where y.id=year_id;
$$;
revoke all on function private.spmb_year_archived(uuid) from public, anon, authenticated;

-- Readers retain labels only for their own history, even if the wave has closed.
alter policy registration_waves_anon_select on public.registration_waves using (
  is_active and exists (select from public.academic_years y where y.id=academic_year_id and y.is_active)
);
-- Avoid circular RLS between years and waves.
create function private.has_spmb_history(year_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.registrations r join public.registration_waves w on w.id=r.wave_id
    where w.academic_year_id=year_id and r.user_id=auth.uid()
  );
$$;
revoke all on function private.has_spmb_history(uuid) from public, anon;
grant execute on function private.has_spmb_history(uuid) to authenticated;
alter policy academic_years_select on public.academic_years using (
  is_active or (select private.is_spmb_staff()) or private.has_spmb_history(id)
);
alter policy registration_waves_select on public.registration_waves using (
  (select private.is_spmb_staff())
  or exists (select from public.registrations r where r.user_id=(select auth.uid()) and r.wave_id=registration_waves.id)
  or (is_active and exists (select from public.academic_years y where y.id=academic_year_id and y.is_active))
);

-- Only the RPC may activate or archive a year. Empty preparation years remain deletable.
drop policy academic_years_insert on public.academic_years;
drop policy academic_years_update on public.academic_years;
alter policy academic_years_delete on public.academic_years using (
  (select private.is_admin()) and not is_active and archived_at is null
  and not exists (select from public.registration_waves w join public.registrations r on r.wave_id=w.id
                  where w.academic_year_id=academic_years.id)
);

create function public.save_spmb_year(payload jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  target uuid := nullif(payload->>'id','')::uuid;
  activate boolean := (payload->>'is_active')::boolean;
  previous_active boolean;
  label text := btrim(payload->>'name');
  starts date := (payload->>'start_date')::date;
  ends date := (payload->>'end_date')::date;
  quota integer := (payload->>'total_quota')::integer;
begin
  if not private.is_admin() then raise exception 'Hanya admin yang dapat menyimpan tahun ajaran.'; end if;
  if activate is null or length(label) not between 4 and 30 or quota not between 1 and 5000 then
    raise exception 'Periksa data tahun ajaran.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('public.save_spmb_year',0));
  -- Lock the current year before the target. FOR UPDATE conflicts with a wave
  -- editor's KEY SHARE even when archival changes only non-key columns.
  if activate then
    perform 1 from public.academic_years where is_active for update;
  end if;
  if target is not null then
    select is_active into previous_active from public.academic_years where id=target for update;
    if not found then raise exception 'Tahun ajaran tidak ditemukan.'; end if;
    if private.spmb_year_archived(target) then raise exception 'Arsip tahun ajaran tidak dapat diubah.'; end if;
    if previous_active and not activate then
      update public.academic_years set is_active=false, archived_at=clock_timestamp() where id=target;
      return target;
    end if;
  end if;
  if activate then
    update public.academic_years set is_active=false, archived_at=clock_timestamp()
      where is_active and id is distinct from target;
  end if;
  if target is null then
    insert into public.academic_years(name,start_date,end_date,total_quota,is_active)
      values(label,starts,ends,quota,activate) returning id into target;
  else
    update public.academic_years set name=label,start_date=starts,end_date=ends,
      total_quota=quota,is_active=activate where id=target;
  end if;
  return target;
end;
$$;
revoke all on function public.save_spmb_year(jsonb) from public, anon;
grant execute on function public.save_spmb_year(jsonb) to authenticated;

create function private.guard_spmb_wave() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    -- The wave row is already locked. KEY SHARE is compatible with a submission's
    -- NO KEY UPDATE on the year, so the two operations cannot deadlock each other.
    perform 1 from public.academic_years where id=old.academic_year_id for key share;
    if private.spmb_year_archived(old.academic_year_id) then raise exception 'Gelombang arsip terkunci.'; end if;
    if (tg_op='DELETE' or new.academic_year_id<>old.academic_year_id)
       and exists (select from public.registrations where wave_id=old.id) then
      raise exception 'Gelombang berisi pendaftar tidak dapat dipindah atau dihapus.';
    end if;
    if tg_op='DELETE' then return old; end if;
  end if;
  perform 1 from public.academic_years where id=new.academic_year_id for key share;
  if private.spmb_year_archived(new.academic_year_id) then raise exception 'Gelombang arsip terkunci.'; end if;
  return new;
end;
$$;
create trigger guard_spmb_wave before insert or update or delete on public.registration_waves
for each row execute function private.guard_spmb_wave();

-- Serialize seat counts on the year, then lock and recheck the wave's affiliation.
create function private.lock_spmb_year(wave uuid) returns public.academic_years
language plpgsql security definer set search_path = '' as $$
declare
  y public.academic_years;
begin
  select ay.* into y from public.academic_years ay join public.registration_waves w on w.academic_year_id=ay.id
    where ay.is_active and w.id=wave for no key update of ay;
  if not found then raise exception 'Tahun ajaran tidak aktif.'; end if;
  perform 1 from public.registration_waves where id=wave and academic_year_id=y.id for share;
  if not found then raise exception 'Tahun gelombang berubah. Muat ulang halaman.'; end if;
  return y;
end;
$$;
revoke all on function private.lock_spmb_year(uuid) from public, anon, authenticated;

alter policy registrations_insert on public.registrations with check (
  user_id=(select auth.uid()) and status='draft'
);
alter policy registrations_update on public.registrations using (
  (select private.is_spmb_staff()) or (user_id=(select auth.uid()) and status='draft')
);
drop policy registrations_delete on public.registrations;

create function private.guard_spmb_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  y public.academic_years;
  w public.registration_waves;
  used_year bigint;
  used_wave bigint;
begin
  if tg_op='DELETE' then raise exception 'Pendaftaran tidak dapat dihapus.'; end if;
  y := private.lock_spmb_year(new.wave_id);
  if tg_op='INSERT' then
    -- This trigger runs before trg_registrations_number. QR hashes are case-insensitive,
    -- so the ordinary unique constraint alone cannot prevent a collision with history.
    if auth.uid() is not null and nullif(btrim(new.registration_number),'') is not null then
      raise exception 'Nomor pendaftaran ditentukan otomatis.';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text||':'||y.id::text,0));
    if exists (select from public.registrations r join public.registration_waves rw on rw.id=r.wave_id
               where r.user_id=new.user_id and rw.academic_year_id=y.id) then
      raise exception 'Akun sudah memiliki pendaftaran pada tahun ajaran ini.' using errcode='23505';
    end if;
  else
    if (new.id,new.user_id,new.registration_number) is distinct from (old.id,old.user_id,old.registration_number)
      or (old.status<>'draft' and new.status='draft') then
      raise exception 'Identitas dan status pendaftaran terkunci.';
    end if;
    if new.wave_id<>old.wave_id and (old.status<>'draft' or not exists (
      select from public.registration_waves where id=old.wave_id and academic_year_id=y.id
    )) then raise exception 'Hanya draf dalam tahun yang sama dapat pindah gelombang.'; end if;
    if old.status<>'draft' then new.submitted_at := old.submitted_at; end if;
  end if;

  if tg_op='INSERT' or new.wave_id<>old.wave_id or (old.status='draft' and new.status<>'draft')
     or (old.status='rejected' and new.status<>'rejected') then
    select * into w from public.registration_waves where id=new.wave_id;
    if not w.is_active or clock_timestamp() not between w.start_at and w.end_at then
      raise exception 'Gelombang belum dibuka atau sudah ditutup.';
    end if;
    select count(*),count(*) filter (where r.wave_id=w.id) into used_year,used_wave
      from public.registrations r join public.registration_waves rw on rw.id=r.wave_id
      where rw.academic_year_id=y.id and r.status not in ('draft','rejected');
    if used_year>=y.total_quota or used_wave>=w.quota then raise exception 'Kuota tahun atau gelombang sudah penuh.'; end if;
  end if;
  if new.status='draft' then new.submitted_at := null;
  elsif tg_op='INSERT' or old.status='draft' then new.submitted_at := clock_timestamp();
  end if;
  return new;
end;
$$;
create trigger guard_spmb_registration before insert or update or delete on public.registrations
for each row execute function private.guard_spmb_registration();

create function private.guard_spmb_document() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r public.registrations;
begin
  if tg_op='UPDATE' and new.registration_id<>old.registration_id then raise exception 'Dokumen tidak dapat dipindah.'; end if;
  select * into strict r from public.registrations
    where id=case when tg_op='DELETE' then old.registration_id else new.registration_id end for share;
  perform private.lock_spmb_year(r.wave_id);
  if tg_op='DELETE' then return old; end if;
  if (tg_op='INSERT' or new.storage_path<>old.storage_path) and
     (split_part(new.storage_path,'/',1)<>r.user_id::text or split_part(new.storage_path,'/',2)<>r.id::text) then
    raise exception 'Lokasi dokumen tidak sesuai pendaftaran.';
  end if;
  return new;
end;
$$;
create trigger guard_spmb_document before insert or update or delete on public.registration_documents
for each row execute function private.guard_spmb_document();

-- Hold registration and year locks while applying Storage policies. A stale request cannot
-- replace or delete archived objects even when it began before the switch.
create function private.spmb_draft_path(path text) returns boolean
language sql security definer set search_path = '' as $$
  select exists (
    select from public.registrations r join public.registration_waves w on w.id=r.wave_id
    join public.academic_years y on y.id=w.academic_year_id
    where y.is_active and r.status='draft' and r.user_id=auth.uid()
      and split_part(path,'/',1)=r.user_id::text and split_part(path,'/',2)=r.id::text
    for share of r,y
  );
$$;
revoke all on function private.spmb_draft_path(text) from public, anon;
grant execute on function private.spmb_draft_path(text) to authenticated;
alter policy spmb_private_owner_insert on storage.objects
  with check (bucket_id='spmb-private' and private.spmb_draft_path(name));
alter policy spmb_private_owner_update on storage.objects
  using (bucket_id='spmb-private' and private.spmb_draft_path(name))
  with check (bucket_id='spmb-private' and private.spmb_draft_path(name));
alter policy spmb_private_owner_or_admin_delete on storage.objects
  using (bucket_id='spmb-private' and private.spmb_draft_path(name));
alter policy reg_docs_insert on public.registration_documents with check (
  (select private.is_spmb_staff()) or (status='pending_verification' and private.spmb_draft_path(storage_path))
);
alter policy reg_docs_update on public.registration_documents using (
  (select private.is_spmb_staff()) or private.spmb_draft_path(storage_path)
);

-- Aggregate before PostgREST pagination. Legacy drafts count for archival only.
create function public.spmb_wave_counts()
returns table(wave_id uuid, used int, has_registrations boolean, is_open boolean)
language sql stable security invoker set search_path = '' as $$
  with counts as (
    select w.id, w.academic_year_id, w.quota, w.is_active, w.start_at, w.end_at,
      (count(r.id) filter (where r.status not in ('draft','rejected')))::int as occupied,
      count(r.id)>0 as populated
    from public.registration_waves w left join public.registrations r on r.wave_id=w.id
    where (select private.is_admin()) group by w.id
  )
  select c.id, c.occupied, c.populated,
    y.is_active and c.is_active and now() between c.start_at and c.end_at
    and c.occupied<c.quota and sum(c.occupied) over (partition by y.id)<y.total_quota
  from counts c join public.academic_years y on y.id=c.academic_year_id;
$$;
revoke all on function public.spmb_wave_counts() from public, anon;
grant execute on function public.spmb_wave_counts() to authenticated;
