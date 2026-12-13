import { applyCorrection, getCorrection } from '#lib/server/services/correction.service';
import { error, fail } from '@sveltejs/kit';
import {
  documentReviewSchema,
  registrationDecisionSchema
} from '#lib/schemas/spmb.schema';
import { getSiteSettings } from '#lib/server/services/cms.service';
import { sendSpmbStatusEmail } from '#lib/server/services/mail.service';
import { normalizeParentData, resolveYearScope } from '#lib/server/services/spmb.service';
import { SPMB_STAFF_ROLES } from '#lib/server/supabase';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
  if (!locals.supabase) {
    throw error(503, 'Koneksi Supabase belum aktif.');
  }

  const { year, waves, waveIds } = await resolveYearScope(locals.supabase, url.searchParams.get('year'));
  if (!year || !waveIds.length) throw error(404, 'Tahun pendaftaran tidak ditemukan.');
  const { data: registration } = await locals.supabase
    .from('registrations')
    .select('*')
    .in('wave_id', waveIds)
    .eq('id', params.id)
    .maybeSingle();

  if (!registration) {
    throw error(404, 'Data pendaftar tidak ditemukan.');
  }

  const [docsRes, logsRes, applicantRes] = await Promise.all([
    locals.supabase
      .from('registration_documents')
      .select('*')
      .eq('registration_id', registration.id)
      .order('created_at', { ascending: true }),
    locals.supabase
      .from('registration_logs')
      .select('*')
      .eq('registration_id', registration.id)
      .order('created_at', { ascending: false }),
    locals.supabase.from('profiles').select('email, full_name').eq('id', registration.user_id).maybeSingle()
  ]);

  return {
    correction: year.is_active ? await getCorrection(locals.supabase, registration.id) : null,
    registration,
    parentData: normalizeParentData(registration.parent_data),
    applicantEmail: applicantRes.data?.email ?? '',
    year,
    readOnly: !year.is_active,
    wave: waves.find(w => w.id === registration.wave_id) ?? null,
    documents: docsRes.data ?? [],
    logs: logsRes.data ?? []
  };
};

async function canReview(locals: App.Locals, id: string) {
  const { data, error } = await locals.supabase!.from('registrations')
    .select('id,wave:registration_waves!inner(year:academic_years!inner(is_active))')
    .eq('id', id).eq('wave.year.is_active', true).maybeSingle();
  return !error && Boolean(data);
}

export const actions: Actions = {
  correction: async ({ request, locals, params }) => {
    if (!locals.supabase || !locals.user || !locals.profile || !SPMB_STAFF_ROLES.includes(locals.profile.role)
      || !await canReview(locals, params.id)) {
      return fail(403, { error: 'Hanya panitia tahun aktif yang dapat mengelola koreksi.' });
    }
    const fd = await request.formData();
    const action = fd.get('action');
    if ((action !== 'open' && action !== 'cancel') || !fd.get('version')) {
      return fail(400, { error: 'Permintaan koreksi tidak valid.' });
    }
    const payload = action === 'open' ? {
      fields: fd.getAll('field'),
      documents: Object.fromEntries(fd.getAll('document').map(k => [String(k), fd.get('reason:' + k)])),
      note: fd.get('note')
    } : { reason: fd.get('reason'), confirmed: fd.get('confirmed') === 'on' };
    const result = await applyCorrection(locals.supabase, params.id, action, Number(fd.get('version')), payload);
    if (result.error) return fail(400, { error: result.error });
    return { success: (action === 'open' ? 'Koreksi diminta.' : 'Koreksi dibatalkan.') + (result.mailNote ?? '') };
  },

  reviewDocument: async ({ request, locals, params }) => {
    if (!locals.supabase || !locals.user) {
      return fail(401, { error: 'Autentikasi diperlukan.' });
    }
    const role = locals.profile?.role;
    if (!role || !SPMB_STAFF_ROLES.includes(role)) {
      return fail(403, { error: 'Hanya Verifikator atau Admin yang dapat menilai berkas.' });
    }

    if (!await canReview(locals, params.id)) {
      return fail(403, { error: 'Hanya pendaftaran tahun aktif yang dapat diubah.' });
    }
    if ((await getCorrection(locals.supabase, params.id)).round) {
      return fail(409, { error: 'Tunggu pengiriman ulang atau batalkan koreksi terlebih dahulu.' });
    }
    const fd = await request.formData();
    const parsed = documentReviewSchema.safeParse({
      document_id: String(fd.get('document_id') ?? ''),
      status: String(fd.get('status') ?? ''),
      revision_note: String(fd.get('revision_note') ?? '')
    });

    if (!parsed.success) {
      return fail(400, {
        error: parsed.error.issues[0]?.message ?? 'Periksa keputusan dan catatan berkas.'
      });
    }

    const updatedAt = fd.get('updated_at');
    if (typeof updatedAt !== 'string' || !updatedAt) return fail(400, { error: 'Versi berkas wajib diisi.' });
    const { data: updated, error: updateErr } = await locals.supabase
      .from('registration_documents')
      .update({
        status: parsed.data.status,
        revision_note: parsed.data.status === 'verified' ? null : parsed.data.revision_note,
        reviewed_by: locals.user.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', parsed.data.document_id)
      .eq('registration_id', params.id)
      .eq('updated_at', updatedAt)
      .select('id').maybeSingle();

    if (updateErr) {
      return fail(500, { error: updateErr.message });
    }

    if (!updated) return fail(409, { error: 'Berkas sudah berubah. Muat ulang dan periksa kembali.' });
    return {
      success:
        parsed.data.status === 'verified'
          ? 'Berkas ditandai Valid.'
          : 'Permintaan revisi berkas berhasil dicatat.'
    };
  },

  decideRegistration: async ({ request, locals, params }) => {
    if (!locals.supabase || !locals.user) {
      return fail(401, { error: 'Autentikasi diperlukan.' });
    }
    const role = locals.profile?.role;
    if (!role || !SPMB_STAFF_ROLES.includes(role)) {
      return fail(403, { error: 'Hanya Verifikator atau Admin yang dapat menetapkan status.' });
    }

    if (!await canReview(locals, params.id)) {
      return fail(403, { error: 'Hanya pendaftaran tahun aktif yang dapat diubah.' });
    }
    if ((await getCorrection(locals.supabase, params.id)).round) {
      return fail(409, { error: 'Tunggu pengiriman ulang atau batalkan koreksi terlebih dahulu.' });
    }
    const fd = await request.formData();
    const parsed = registrationDecisionSchema.safeParse({
      status: String(fd.get('status') ?? ''),
      verification_notes: String(fd.get('verification_notes') ?? '')
    });

    if (!parsed.success) {
      return fail(400, {
        error: parsed.error.issues[0]?.message ?? 'Periksa keputusan status pendaftaran.'
      });
    }

    const { data: currentReg } = await locals.supabase
      .from('registrations')
      .select('id, user_id, full_name, registration_number, status')
      .eq('id', params.id)
      .maybeSingle();

    if (!currentReg) {
      return fail(404, { error: 'Data pendaftar tidak ditemukan.' });
    }

    if (currentReg.status === 'revision_needed' || currentReg.status === 'draft') {
      return fail(409, { error: 'Tunggu pengiriman pendaftaran atau selesaikan koreksi terlebih dahulu.' });
    }

    const updatedAt = fd.get('updated_at');
    if (typeof updatedAt !== 'string' || !updatedAt) return fail(400, { error: 'Versi pendaftaran wajib diisi.' });
    const { data: updated, error: updateErr } = await locals.supabase
      .from('registrations')
      .update({
        status: parsed.data.status,
        verification_notes: parsed.data.verification_notes || null,
        verified_by: locals.user.id,
        verified_at: new Date().toISOString()
      })
      .eq('id', params.id)
      .eq('updated_at', updatedAt)
      .select('id').maybeSingle();

    if (updateErr) {
      return fail(500, { error: updateErr.message });
    }

    if (!updated) return fail(409, { error: 'Pendaftaran sudah berubah. Muat ulang dan periksa kembali.' });
    const [profileRes, settings] = await Promise.all([
      locals.supabase.from('profiles').select('email').eq('id', currentReg.user_id).maybeSingle(),
      getSiteSettings(locals.supabase)
    ]);

    let mailNote = '';
    if (profileRes.data?.email) {
      const mailResult = await sendSpmbStatusEmail({
        to: profileRes.data.email,
        studentName: currentReg.full_name,
        registrationNumber: currentReg.registration_number,
        schoolName: settings.schoolName,
        newStatus: parsed.data.status,
        note: parsed.data.verification_notes || null
      });
      if (mailResult.sent) {
        mailNote = ' Notifikasi email terkirim ke pendaftar.';
      } else if (mailResult.skipped) {
        mailNote = ' Email dilewati karena RESEND_API_KEY belum diatur.';
      } else if (mailResult.error) {
        mailNote = ` Catatan email: ${mailResult.error}`;
      }
    }

    return {
      success: `Status pendaftaran diperbarui dan tercatat ke Audit Trail.${mailNote}`
    };
  }
};
