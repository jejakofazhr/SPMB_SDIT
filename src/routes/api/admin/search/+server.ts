import { resolveYearScope } from '#lib/server/services/spmb.service';
import { json } from '@sveltejs/kit';
import {
  ADMIN_PANEL_ROLES,
  CMS_STAFF_ROLES,
  SPMB_STAFF_ROLES
} from '#lib/server/supabase';
import type { AdminSearchResultItem } from '#lib/types/admin.types';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.supabase || !locals.user) {
    return json({ items: [] as AdminSearchResultItem[] }, { status: 401 });
  }

  const role = locals.profile?.role;
  if (!role || !ADMIN_PANEL_ROLES.includes(role)) {
    return json({ items: [] as AdminSearchResultItem[] }, { status: 403 });
  }

  // Strip PostgREST filter delimiters so punctuation in queries cannot break .or() predicates.
  const q = (url.searchParams.get('q') ?? '').replace(/[,()*%\\]/g, ' ').trim();
  if (q.length < 2) {
    return json({ items: [] as AdminSearchResultItem[] });
  }

  const items: AdminSearchResultItem[] = [];
  const tasks: Promise<void>[] = [];

  if (SPMB_STAFF_ROLES.includes(role)) {
    tasks.push(
      (async () => {
        const { year, waveIds } = await resolveYearScope(locals.supabase, url.searchParams.get('year'));
        if (!year || !waveIds.length) return;
        const { data } = await locals.supabase!
          .from('registrations')
          .select('id, registration_number, full_name, status')
          .in('wave_id', waveIds)
          .or(`full_name.ilike.%${q}%,registration_number.ilike.%${q}%,nisn.ilike.%${q}%`)
          .order('created_at', { ascending: false })
          .limit(6);

        for (const r of data ?? []) {
          items.push({
            id: `reg-${r.id}`,
            group: 'Pendaftar SPMB',
            title: r.full_name,
            subtitle: `${year.name} · ${r.registration_number} · ${r.status}`,
            href: `/admin/spmb/pendaftar/${r.id}?year=${year.id}`
          });
        }
      })()
    );
  }

  if (CMS_STAFF_ROLES.includes(role)) {
    tasks.push(
      (async () => {
        const { data } = await locals.supabase!
          .from('posts')
          .select('id, title, category, status')
          .ilike('title', `%${q}%`)
          .order('created_at', { ascending: false })
          .limit(4);

        for (const p of data ?? []) {
          items.push({
            id: `post-${p.id}`,
            group: 'Berita & Pengumuman',
            title: p.title,
            subtitle: `${p.category} · ${p.status}`,
            href: '/admin/cms/berita'
          });
        }
      })(),
      (async () => {
        const { data } = await locals.supabase!
          .from('staff_members')
          .select('id, full_name, role_title')
          .or(`full_name.ilike.%${q}%,role_title.ilike.%${q}%`)
          .limit(4);

        for (const s of data ?? []) {
          items.push({
            id: `staff-${s.id}`,
            group: 'Guru & Staf',
            title: s.full_name,
            subtitle: s.role_title,
            href: '/admin/cms/guru'
          });
        }
      })()
    );
  }

  await Promise.all(tasks);
  return json({ items });
};
