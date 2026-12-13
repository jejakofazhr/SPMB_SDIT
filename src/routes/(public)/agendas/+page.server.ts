import type { Agenda } from '#lib/types/database.types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) {
    return { agendas: [] as Agenda[] };
  }

  const { data } = await locals.supabase
    .from('agendas')
    .select('*')
    .order('start_at', { ascending: true });

  return {
    agendas: data ?? []
  };
};
