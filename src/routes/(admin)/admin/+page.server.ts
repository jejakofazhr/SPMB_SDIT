import { collectReportRows, resolveYearScope } from '#lib/server/services/spmb.service';
import { getAdminOverviewCounts } from '#lib/server/services/cms.service';
import { SPMB_STAFF_ROLES } from '#lib/server/supabase';
import type { Registration } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

export interface DailyTrendPoint {
  dateKey: string;
  label: string;
  count: number;
}

function buildLast14DaysTrend(timestamps: string[]): DailyTrendPoint[] {
  const counts = new Map<string, number>();
  for (const ts of timestamps) {
    const key = new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const today = new Date();
  const points: DailyTrendPoint[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
    const label = d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short' });
    points.push({ dateKey: key, label, count: counts.get(key) ?? 0 });
  }
  return points;
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const client = locals.profile && SPMB_STAFF_ROLES.includes(locals.profile.role) ? locals.supabase : null;
  const requestedYear = url.searchParams.get('year');
  const { year, years, waveIds } = await resolveYearScope(client, requestedYear);
  const yearId = year?.id ?? requestedYear;
  const listUrl = '/admin/spmb/pendaftar' + (yearId === null ? '' : '?year=' + encodeURIComponent(yearId));
  const counts = await getAdminOverviewCounts(locals.supabase, waveIds);
  if (!client || !waveIds.length) {
    return {
      counts, year, years, listUrl, occupied: 0, pendingQueue: [] as Registration[],
      dailyTrend: buildLast14DaysTrend([]), pendingCount: 0
    };
  }

  const [queue, rows] = await Promise.all([
    client.from('registrations').select('*').in('wave_id', waveIds)
      .in('status', ['pending_verification', 'submitted'])
      .order('submitted_at', { ascending: true }).limit(5),
    collectReportRows(offset => client.from('registrations')
      .select('status,created_at', { count: 'exact' }).in('wave_id', waveIds)
      .order('id').range(offset, offset + 499))
  ]);
  if (queue.error) throw queue.error;
  return {
    counts, year, years, listUrl,
    occupied: rows.filter(r => r.status !== 'draft' && r.status !== 'rejected').length,
    pendingQueue: queue.data,
    dailyTrend: buildLast14DaysTrend(rows.map(r => r.created_at)),
    pendingCount: rows.filter(r => r.status === 'pending_verification' || r.status === 'submitted').length
  };
};
