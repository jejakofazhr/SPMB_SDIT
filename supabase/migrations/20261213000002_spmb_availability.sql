-- One snapshot for the active year, published schedule, and seats. Include
-- unpublished waves in the annual total without exposing them to callers.
create function public.spmb_availability() returns jsonb
language sql stable security definer set search_path = '' as $$
  with active as (
    select * from public.academic_years where is_active
  ), occupied as (
    select w.id, count(r.id)::int as used
    from active a join public.registration_waves w on w.academic_year_id=a.id
    left join public.registrations r on r.wave_id=w.id and r.status not in ('draft','rejected')
    group by w.id
  ), published as (
    select w as wave, o.used,
      greatest(0, least(w.quota-o.used, a.total_quota-(select sum(used) from occupied))) as remaining
    from active a join public.registration_waves w on w.academic_year_id=a.id
    join occupied o on o.id=w.id where w.is_active
  )
  select jsonb_build_object(
    'activeYear', (select to_jsonb(a) from active a),
    'waves', coalesce(jsonb_agg(to_jsonb(wave) || jsonb_build_object(
      'usedQuota', used, 'remainingQuota', remaining,
      'isOpen', remaining>0 and now() between (wave).start_at and (wave).end_at
    ) order by (wave).start_at, (wave).id), '[]'::jsonb)
  ) from published;
$$;
revoke all on function public.spmb_availability() from public;
grant execute on function public.spmb_availability() to anon, authenticated;
