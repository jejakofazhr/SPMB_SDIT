import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AcademicYear,
  Database,
  Json,
  Registration,
  RegistrationDocument,
  RegistrationLog,
  RegistrationWave
} from '#lib/types/database.types';

export interface ParentMemberData {
  name: string;
  nik: string;
  occupation: string;
  phone: string;
  income: string;
}

export interface GuardianData {
  name: string;
  relation: string;
  occupation: string;
  phone: string;
}

export interface NormalizedParentData {
  father: ParentMemberData;
  mother: ParentMemberData;
  guardian: GuardianData;
}

export type ActiveWaveContext = Database['public']['Functions']['spmb_availability']['Returns'];

export interface StudentRegistrationBundle {
  registration: Registration | null;
  wave: RegistrationWave | null;
  academicYear: AcademicYear | null;
  documents: RegistrationDocument[];
  logs: RegistrationLog[];
}

function asObj(val: Json | undefined): Record<string, Json | undefined> {
  return val && typeof val === 'object' && !Array.isArray(val) ? val : {};
}

function asStr(val: Json | undefined): string {
  return typeof val === 'string' ? val : '';
}

export function normalizeParentData(raw: Json | null | undefined): NormalizedParentData {
  const root = asObj(raw ?? undefined);
  const father = asObj(root.father);
  const mother = asObj(root.mother);
  const guardian = asObj(root.guardian);

  return {
    father: {
      name: asStr(father.name),
      nik: asStr(father.nik),
      occupation: asStr(father.occupation),
      phone: asStr(father.phone),
      income: asStr(father.income)
    },
    mother: {
      name: asStr(mother.name),
      nik: asStr(mother.nik),
      occupation: asStr(mother.occupation),
      phone: asStr(mother.phone),
      income: asStr(mother.income)
    },
    guardian: {
      name: asStr(guardian.name),
      relation: asStr(guardian.relation),
      occupation: asStr(guardian.occupation),
      phone: asStr(guardian.phone)
    }
  };
}

export async function getActiveWaveContext(
  supabase: SupabaseClient<Database> | null,
  includeClosed = false
): Promise<ActiveWaveContext> {
  if (!supabase) return { activeYear: null, waves: [] };
  const { data, error } = await supabase.rpc('spmb_availability');
  if (error || !data) throw new Error('Gagal membaca jadwal dan kuota pendaftaran.');
  return { activeYear: data.activeYear, waves: data.waves.filter(w => includeClosed || w.isOpen) };
}

type RegistrationWithYear = Registration & {
  wave: RegistrationWave & { year: AcademicYear };
};

export async function getStudentHistory(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase
    .from('registrations')
    .select('id,registration_number,status,full_name,wave:registration_waves!inner(name,academic_year_id,year:academic_years!inner(name,start_date))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .overrideTypes<Array<Pick<Registration,'id'|'registration_number'|'status'|'full_name'> & {
      wave: { name: string; academic_year_id: string; year: Pick<AcademicYear,'name'|'start_date'> }
    }>, { merge: false }>();
  if (error) throw new Error('Gagal membaca riwayat pendaftaran.');
  return data.sort((a,b) => b.wave.year.start_date.localeCompare(a.wave.year.start_date));
}

export async function getStudentRegistrationBundle(
  supabase: SupabaseClient<Database> | null,
  userId: string,
  yearId: string | null,
  registrationId?: string
): Promise<StudentRegistrationBundle> {
  const empty = { registration: null, wave: null, academicYear: null, documents: [], logs: [] };
  if (!supabase || !yearId) return empty;

  let query = supabase.from('registrations')
    .select('*,wave:registration_waves!inner(*,year:academic_years!inner(*))')
    .eq('user_id', userId)
    .eq('wave.academic_year_id', yearId);
  if (registrationId) query = query.eq('id', registrationId);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(1)
    .maybeSingle().overrideTypes<RegistrationWithYear | null, { merge: false }>();
  if (error) throw new Error('Gagal membaca pendaftaran.');
  if (!data) return empty;
  const { wave: { year: academicYear, ...wave }, ...registration } = data;
  const [docs, logs] = await Promise.all([
    supabase.from('registration_documents').select('*').eq('registration_id', registration.id)
      .order('created_at', { ascending: true }),
    supabase.from('registration_logs').select('*').eq('registration_id', registration.id)
      .order('created_at', { ascending: false })
  ]);
  if (docs.error || logs.error) throw new Error('Gagal membaca berkas atau riwayat status.');
  return { registration, wave, academicYear, documents: docs.data, logs: logs.data };
}

export async function getActiveDraft(
  supabase: SupabaseClient<Database>, userId: string, id: string
) {
  const { data, error } = await supabase.from('registrations')
    .select('id,status,wave:registration_waves!inner(academic_year_id,year:academic_years!inner(is_active))')
    .eq('id', id).eq('user_id', userId).eq('status', 'draft').eq('wave.year.is_active', true)
    .maybeSingle();
  if (error) throw new Error('Gagal memeriksa draf pendaftaran.');
  return data;
}

type Client = SupabaseClient<Database>;

export async function resolveYearScope(client: Client | null, yearId: string | null) {
  const empty = { waves: [] as RegistrationWave[], waveIds: [] as string[] };
  if (!client) return { ...empty, years: [] as AcademicYear[], year: null };
  const { data: years, error } = await client.from('academic_years').select('*')
    .order('start_date', { ascending: false });
  if (error) throw error;
  const year = years.find(y => yearId === null ? y.is_active : y.id === yearId) ?? null;
  if (!year) return { ...empty, years, year };
  const { data: waves, error: waveError } = await client.from('registration_waves')
    .select('*').eq('academic_year_id', year.id).order('start_at', { ascending: false });
  if (waveError) throw waveError;
  return { year, years, waves, waveIds: waves.map(w => w.id) };
}

// PostgREST can cap responses below the requested batch size.
export async function collectReportRows<T>(query: (offset: number) => PromiseLike<{
  data: T[] | null; count: number | null; error: unknown
}>, start = 0, limit = Infinity) {
  const rows: T[] = [];
  while (rows.length < limit) {
    const { data, count, error } = await query(start + rows.length);
    if (error) throw error;
    if (!data?.length) break;
    rows.push(...data);
    if (count !== null && start + rows.length >= count) break;
  }
  return rows;
}

export const reportPageSize = 200;

export async function registrationReport(client: Client | null, params: URLSearchParams, download = false) {
  const scope = await resolveYearScope(client, params.get('year'));
  const q = (params.get('q') ?? '').replace(/[,()*%\\]/g, ' ').trim();
  const status = params.get('status')?.trim() ?? 'all';
  const track = params.get('track')?.trim() ?? 'all';
  const waveId = params.get('wave')?.trim() ?? 'all';
  const filters = { q, status, track, waveId };
  const ids = scope.waveIds.filter(id => waveId === 'all' || id === waveId);
  const summary = { total: 0, pending: 0, revision: 0, verified: 0, accepted: 0 };
  const base = { ...scope, filters, summary, pageSize: reportPageSize };
  if (!client || !ids.length) return { ...base, page: 1, registrations: [] as Registration[] };

  function filtered<T extends '*' | 'status'>(columns: T) {
    let query = client!.from('registrations').select(columns, { count: 'exact' })
      .in('wave_id', ids).order('created_at', { ascending: false }).order('id');
    if (status === 'pending') query = query.in('status', ['submitted', 'pending_verification']);
    else if (status !== 'all') query = query.eq('status', status as Registration['status']);
    if (track !== 'all') query = query.eq('track', track as Registration['track']);
    if (q) query = query.or(`full_name.ilike.%${q}%,registration_number.ilike.%${q}%,nisn.ilike.%${q}%`);
    return query;
  }

  if (download) {
    const registrations = await collectReportRows(offset => filtered('*').range(offset, offset + 499));
    return { ...base, page: 1, registrations };
  }

  const statuses = await collectReportRows(offset => filtered('status').range(offset, offset + 499));
  summary.total = statuses.length;
  for (const { status } of statuses) {
    if (status === 'submitted' || status === 'pending_verification') summary.pending++;
    if (status === 'revision_needed') summary.revision++;
    if (status === 'verified') summary.verified++;
    if (status === 'accepted') summary.accepted++;
  }
  const requested = Math.floor(Number(params.get('page'))) || 1;
  const page = Math.max(1, Math.min(requested, Math.ceil(summary.total / reportPageSize)));
  const offset = (page - 1) * reportPageSize;
  const registrations = await collectReportRows(
    start => filtered('*').range(start, offset + reportPageSize - 1), offset, reportPageSize
  );
  return { ...base, page, registrations };
}
