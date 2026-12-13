import { error } from '@sveltejs/kit';
import {
  generateSpmbCsvString,
  generateSpmbExcelBuffer
} from '#lib/server/services/export.service';
import { SPMB_STAFF_ROLES } from '#lib/server/supabase';
import { registrationReport } from '#lib/server/services/spmb.service';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.supabase || !locals.user) {
    throw error(401, 'Autentikasi diperlukan.');
  }

  const role = locals.profile?.role;
  if (!role || !SPMB_STAFF_ROLES.includes(role)) {
    throw error(403, 'Hanya Verifikator atau Admin yang diizinkan mengekspor data SPMB.');
  }

  const format = url.searchParams.get('format') === 'csv' ? 'csv' : 'xlsx';
  const { registrations, waves, year } = await registrationReport(locals.supabase, url.searchParams, true);
  const ctx = {
    registrations,
    yearName: year?.name ?? '',
    waveNameById: Object.fromEntries(waves.map(w => [w.id, w.name]))
  };

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'csv') {
    const csv = generateSpmbCsvString(ctx);
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="spmb-pendaftar-${stamp}.csv"`,
        'cache-control': 'private, no-store'
      }
    });
  }

  const buffer = await generateSpmbExcelBuffer(ctx);
  return new Response(new Uint8Array(buffer), {
    headers: {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': `attachment; filename="spmb-pendaftar-${stamp}.xlsx"`,
      'cache-control': 'private, no-store'
    }
  });
};
