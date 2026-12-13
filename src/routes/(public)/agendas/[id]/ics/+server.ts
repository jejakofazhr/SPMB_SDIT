import { error } from '@sveltejs/kit';
import { getSiteSettings } from '#lib/server/services/cms.service';
import { buildAgendaIcs } from '#lib/utils/ics';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.supabase) {
    throw error(404, 'Agenda tidak ditemukan.');
  }

  const [{ data: agenda }, settings] = await Promise.all([
    locals.supabase.from('agendas').select('*').eq('id', params.id).maybeSingle(),
    getSiteSettings(locals.supabase)
  ]);

  if (!agenda) {
    throw error(404, 'Agenda tidak ditemukan.');
  }

  const icsBody = buildAgendaIcs(agenda, settings.schoolName);
  const safeName = (agenda.slug || 'agenda-sekolah').replace(/[^a-z0-9-_]/gi, '');

  return new Response(icsBody, {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="${safeName}.ics"`
    }
  });
};
