-- One audit row per round. Version is monotonic across rounds, including cancellation.
create table public.spmb_corrections (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id),
  version integer not null,
  fields text[] not null,
  documents jsonb not null,
  note text not null,
  changes jsonb not null default '{}',
  uploads jsonb not null default '{}',
  opened_by uuid not null references public.profiles(id),
  opened_at timestamptz not null default now(),
  closed_by uuid references public.profiles(id),
  closed_at timestamptz,
  cancellation_reason text,
  unique(registration_id,version)
);
create unique index spmb_one_open on public.spmb_corrections(registration_id) where closed_at is null;
alter table public.spmb_corrections enable row level security;
revoke all on public.spmb_corrections from anon,authenticated;
grant select on public.spmb_corrections to authenticated;
create policy corrections_read on public.spmb_corrections for select to authenticated using (
  (select private.is_spmb_staff()) or ((select private.current_user_role())='student' and exists (
    select from public.registrations where id=registration_id and user_id=auth.uid()
  ))
);

-- Invoker triggers run after the year/registration locks in guard_spmb_*.
-- Only the definer RPC may transition into or out of revision or change its documents.
create function private.protect_correction() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if current_user='authenticated' then
    if tg_table_name='registrations' then
      if old.status='revision_needed' or new.status='revision_needed' then
        raise exception 'Gunakan tindakan koreksi untuk pendaftaran ini.';
      end if;
    elsif exists (select from public.spmb_corrections where closed_at is null
        and registration_id=case when tg_op='DELETE' then old.registration_id else new.registration_id end) then
      raise exception 'Dokumen terkunci selama koreksi.';
    end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
create trigger protect_correction before update on public.registrations
  for each row execute function private.protect_correction();
create trigger protect_correction before insert or update or delete on public.registration_documents
  for each row execute function private.protect_correction();

-- New paths only. Never allow destructive upserts. Storage deletes are limited to
-- unreferenced versions in the active year, including failed metadata writes.
create function private.spmb_version_path(path text, cleanup boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare r public.registrations;
begin
  select reg.* into r from public.registrations reg
    join public.registration_waves w on w.id=reg.wave_id
    join public.academic_years y on y.id=w.academic_year_id
    where y.is_active and split_part(path,'/',1)=reg.user_id::text and split_part(path,'/',2)=reg.id::text
      and (reg.user_id=auth.uid() or (cleanup and private.is_spmb_staff() and reg.status<>'draft'))
    for share of reg,y;
  if not found then return false; end if;
  if cleanup then
    return not exists (select from public.registration_documents where storage_path=path)
      and not exists (select from public.spmb_corrections c, jsonb_each(c.uploads) u
        where c.registration_id=r.id and c.closed_at is null and u.value->>'storage_path'=path);
  end if;
  return r.status='draft' or (r.status='revision_needed' and private.current_user_role()='student'
    and exists (select from public.spmb_corrections c, jsonb_object_keys(c.documents) k
      where c.registration_id=r.id and c.closed_at is null
        and path ~ ('^'||r.user_id||'/'||r.id||'/'||c.id||'/'||k||'-[0-9a-f-]{36}[.](jpg|png|webp|pdf)$')));
end;
$$;
revoke all on function private.spmb_version_path(text,boolean) from public,anon;
grant execute on function private.spmb_version_path(text,boolean) to authenticated;
drop policy spmb_private_owner_update on storage.objects;
alter policy spmb_private_owner_insert on storage.objects with check (
  bucket_id='spmb-private' and private.spmb_version_path(name,false)
);
alter policy spmb_private_owner_or_admin_delete on storage.objects using (
  bucket_id='spmb-private' and private.spmb_version_path(name,true)
);

create function public.apply_spmb_correction(reg_id uuid, action text, expected_version int, payload jsonb)
returns int language plpgsql security definer set search_path='' as $$
declare
  r public.registrations;
  updated public.registrations;
  c public.spmb_corrections;
  limits constant jsonb := '{"full_name":120,"nik":16,"nisn":10,"gender":1,"religion":40,"birth_place":80,"birth_date":10,"address":300,"village":80,"district":80,"city":80,"province":80,"postal_code":12,"phone":24,"father_name":120,"father_phone":24,"father_occupation":80,"father_income":60,"mother_name":120,"mother_phone":24,"mother_occupation":80,"mother_income":60,"guardian_name":120,"guardian_relation":60,"guardian_occupation":80,"guardian_phone":24,"previous_school":140,"previous_school_npsn":20,"graduation_year":4,"average_score":8}';
  next_version int;
  requested text[];
  reasons jsonb;
  note_text text;
  k text;
  v text;
  member text;
  attr text;
  original text;
  obj jsonb;
  data_patch jsonb := '{}';
  path text;
begin
  if action is null or action not in ('open','cancel','save','submit')
     or jsonb_typeof(payload) is distinct from 'object' or auth.uid() is null then
    raise exception 'Permintaan koreksi tidak valid.';
  end if;
  select * into r from public.registrations where id=reg_id and (
    (action in ('open','cancel') and private.is_spmb_staff()) or
    (action in ('save','submit') and user_id=auth.uid() and private.current_user_role()='student')
  ) for update;
  if not found then raise exception 'Akses koreksi ditolak.'; end if;
  perform private.lock_spmb_year(r.wave_id);
  select * into c from public.spmb_corrections where registration_id=reg_id order by version desc limit 1;
  if expected_version is distinct from coalesce(c.version,0) then
    raise exception 'Koreksi sudah berubah. Muat ulang halaman.';
  end if;
  next_version := expected_version+1;
  if action='open' then
    if r.status not in ('pending_verification','revision_needed') or (c.id is not null and c.closed_at is null)
       or (r.status='revision_needed' and c.id is not null) then
      raise exception 'Pendaftaran tidak dapat dibuka untuk koreksi.';
    end if;
    note_text := regexp_replace(payload->>'note','^\s+|\s+$','','g');
    reasons := coalesce(payload->'documents','{}');
    if payload - array['fields','documents','note'] <> '{}' or jsonb_typeof(payload->'note') is distinct from 'string'
       or length(note_text) not between 3 and 600 or jsonb_typeof(reasons)<>'object' then
      raise exception 'Isi catatan umum 3–600 karakter.';
    end if;
    requested := array(select distinct jsonb_array_elements_text(payload->'fields'));
    if exists (select from unnest(requested) key where key is null or not limits ? key) then
      raise exception 'Kolom koreksi tidak diizinkan.';
    end if;
    -- Pre-marked documents cannot be omitted. Legacy requests with missing notes need confirmation.
    select coalesce(jsonb_object_agg(doc_type,revision_note),'{}') || reasons into reasons
      from public.registration_documents where registration_id=reg_id and status='revision_needed';
    if cardinality(requested)=0 and reasons='{}' then raise exception 'Pilih minimal satu butir koreksi.'; end if;
    for k,v in select * from jsonb_each_text(reasons) loop
      if jsonb_typeof(reasons->k)<>'string' or length(regexp_replace(v,'^\s+|\s+$','','g')) not between 3 and 400
        or not exists (select from public.registration_documents where registration_id=reg_id and doc_type::text=k) then
        raise exception 'Pilih dokumen terdaftar dan isi alasan 3–400 karakter.';
      end if;
    end loop;
    insert into public.spmb_corrections(registration_id,version,fields,documents,note,opened_by)
      values(reg_id,next_version,requested,reasons,note_text,auth.uid());
    update public.registration_documents set status='revision_needed',revision_note=reasons->>doc_type::text,
      reviewed_at=now(),reviewed_by=auth.uid() where registration_id=reg_id and reasons ? doc_type::text;
    update public.registrations set status='revision_needed',verification_notes='Permintaan koreksi dibuka.',
      verified_at=null,verified_by=null where id=reg_id;
    if r.status='revision_needed' then
      insert into public.registration_logs(registration_id,from_status,to_status,note,changed_by)
        values(reg_id,r.status,r.status,'Daftar koreksi dikonfirmasi.',auth.uid());
    end if;
    return next_version;
  end if;

  if r.status<>'revision_needed' or c.id is null or c.closed_at is not null then
    raise exception 'Tidak ada putaran koreksi terbuka.';
  end if;
  if action='cancel' then
    note_text := regexp_replace(payload->>'reason','^\s+|\s+$','','g');
    if payload - array['reason','confirmed'] <> '{}' or payload->'confirmed' is distinct from 'true'::jsonb
       or jsonb_typeof(payload->'reason') is distinct from 'string' or length(note_text) not between 3 and 600 then
      raise exception 'Isi alasan dan konfirmasi pembuangan usulan.';
    end if;
    update public.registration_documents set status='pending_verification',reviewed_at=null,reviewed_by=null,
      revision_note=null where registration_id=reg_id and c.documents ? doc_type::text;
    update public.registrations set status='pending_verification',verification_notes='Permintaan koreksi dibatalkan.'
      where id=reg_id;
  else
    if payload - array['changes','uploads'] <> '{}' or jsonb_typeof(coalesce(payload->'changes','{}'))<>'object'
       or jsonb_typeof(coalesce(payload->'uploads','{}'))<>'object' then
      raise exception 'Usulan tidak valid.';
    end if;
    c.changes := c.changes || coalesce(payload->'changes','{}');
    c.uploads := c.uploads || coalesce(payload->'uploads','{}');
    for k,v in select * from jsonb_each_text(c.changes) loop
      if not k=any(c.fields) or jsonb_typeof(c.changes->k)<>'string' then
        raise exception 'Kolom tidak diminta.';
      end if;
      v := regexp_replace(v,'^\s+|\s+$','','g');
      member := split_part(k,'_',1);
      attr := split_part(k,'_',2);
      if member in ('father','mother','guardian') then
        original := r.parent_data->member->>attr;
      else
        original := to_jsonb(r)->>k;
      end if;
      if v=coalesce(regexp_replace(original,'^\s+|\s+$','','g'),'') or
          (case when k='average_score' and v ~ '^[0-9]{1,3}([.][0-9]{1,2})?$'
            then v::numeric=r.average_score else false end) then
        c.changes := c.changes-k;
        continue;
      end if;
      if length(v)>(limits->>k)::int or
         (k='full_name' and length(v)<3) or (k='nik' and v !~ '^[0-9]{16}$') or
         (k='gender' and v not in ('L','P')) or (k='birth_date' and v !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') or
         (k='address' and length(v)<6) or (k='father_phone' and v !~ '^(08|628|[+]628)[0-9]{7,13}$') or
         (k in ('father_name','mother_name','previous_school','birth_place','religion') and length(v)<2) or
         (k='graduation_year' and v<>'' and v !~ '^(20[0-9]{2}|2100)$') or
         (k='average_score' and v<>'' and (case when v ~ '^[0-9]{1,3}([.][0-9]{1,2})?$'
            then v::numeric>100 else true end)) then
        raise exception 'Nilai koreksi tidak valid (%).',k;
      end if;
      c.changes := c.changes || jsonb_build_object(k,v);
      if member in ('father','mother','guardian') then
        if jsonb_typeof(r.parent_data)<>'object' or jsonb_typeof(r.parent_data->member) not in ('object','null') then
          raise exception 'Data orang tua tidak valid. Hubungi panitia.';
        end if;
        r.parent_data := jsonb_set(r.parent_data,array[member],
          coalesce(nullif(r.parent_data->member,'null'::jsonb),'{}') || jsonb_build_object(attr,v));
      else
        data_patch := data_patch || jsonb_build_object(k,nullif(v,''));
      end if;
    end loop;
    updated := jsonb_populate_record(r,data_patch);
    for k,obj in select * from jsonb_each(c.uploads) loop
      path := obj->>'storage_path';
      if not (c.documents ? k) or jsonb_typeof(obj)<>'object' or
        obj - array['file_name','file_size','mime_type','storage_path'] <> '{}' or
        jsonb_typeof(obj->'file_name') is distinct from 'string' or length(btrim(obj->>'file_name')) not between 1 and 255
        or jsonb_typeof(obj->'file_size') is distinct from 'number' or (obj->>'file_size')::bigint not between 1 and 5242880
        or obj->>'mime_type' not in ('image/jpeg','image/png','image/webp','application/pdf')
        or (k='pas_foto' and obj->>'mime_type'='application/pdf')
        or path !~ ('^'||r.user_id||'/'||reg_id||'/'||c.id||'/'||k||'-[0-9a-f-]{36}[.](jpg|png|webp|pdf)$')
        or exists (select from public.registration_documents where storage_path=path) then
        raise exception 'Metadata berkas tidak valid.';
      end if;
      perform 1 from storage.objects where bucket_id='spmb-private' and name=path and owner_id=r.user_id::text
        and metadata->>'mimetype'=obj->>'mime_type' and metadata->>'size'=obj->>'file_size'
        for share;
      if not found then raise exception 'Unggahan belum tersedia.'; end if;
    end loop;
    if action='save' then
      update public.spmb_corrections set version=next_version,changes=c.changes,uploads=c.uploads where id=c.id;
      return next_version;
    end if;
    if not c.changes ?& c.fields or not c.uploads ?& array(select jsonb_object_keys(c.documents)) then
      raise exception 'Lengkapi semua koreksi dengan nilai baru dan unggah berkas yang diminta.';
    end if;
    if not coalesce(length(btrim(updated.full_name))>=3 and updated.nik ~ '^[0-9]{16}$'
      and updated.gender in ('L','P') and updated.birth_date is not null and length(btrim(updated.birth_place))>=2
      and length(btrim(updated.religion))>=2 and length(btrim(updated.address))>=6
      and length(btrim(updated.previous_school))>=2 and length(btrim(updated.parent_data#>>'{father,name}'))>=2
      and length(btrim(updated.parent_data#>>'{mother,name}'))>=2
      and updated.parent_data#>>'{father,phone}' ~ '^(08|628|[+]628)[0-9]{7,13}$',false)
      or (select count(*) from public.registration_documents where registration_id=reg_id
          and doc_type in ('kk','akta_kelahiran','pas_foto'))<>3 then
      raise exception 'Data wajib belum lengkap. Hubungi panitia.';
    end if;
    update public.registration_documents d set storage_path=u.value->>'storage_path',
      file_name=u.value->>'file_name',file_size=(u.value->>'file_size')::bigint,mime_type=u.value->>'mime_type',
      status='pending_verification',reviewed_at=null,reviewed_by=null,revision_note=null
      from jsonb_each(c.uploads) u where d.registration_id=reg_id and d.doc_type::text=u.key;
    update public.registrations set
      full_name=updated.full_name,
      nik=updated.nik,
      nisn=updated.nisn,
      gender=updated.gender,
      religion=updated.religion,
      birth_place=updated.birth_place,
      birth_date=updated.birth_date,
      address=updated.address,
      village=updated.village,
      district=updated.district,
      city=updated.city,
      province=updated.province,
      postal_code=updated.postal_code,
      phone=updated.phone,
      previous_school=updated.previous_school,
      previous_school_npsn=updated.previous_school_npsn,
      graduation_year=updated.graduation_year,
      average_score=updated.average_score,
      parent_data=updated.parent_data,status='pending_verification',verification_notes='Koreksi dikirim ulang.'
      where id=reg_id;
  end if;
  update public.spmb_corrections set version=next_version,closed_at=now(),closed_by=auth.uid(),
    cancellation_reason=note_text,changes='{}',uploads='{}' where id=c.id;
  return next_version;
end;
$$;
revoke all on function public.apply_spmb_correction(uuid,text,int,jsonb) from public,anon;
grant execute on function public.apply_spmb_correction(uuid,text,int,jsonb) to authenticated;
