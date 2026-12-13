import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import {
  SPMB_DOCUMENT_SPECS,
  spmbDraftSchema,
  spmbSubmitRequirementsSchema
} from '#lib/schemas/spmb.schema';
import {
  getActiveWaveContext,
  getStudentRegistrationBundle,
  getActiveDraft,
  normalizeParentData
} from '#lib/server/services/spmb.service';
import type { Json } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

function extractWizardFields(fd: FormData) {
  return {
    registration_id: String(fd.get('registration_id') ?? ''),
    wave_id: String(fd.get('wave_id') ?? ''),
    track: String(fd.get('track') ?? 'reguler'),
    full_name: String(fd.get('full_name') ?? ''),
    nisn: String(fd.get('nisn') ?? ''),
    nik: String(fd.get('nik') ?? ''),
    gender: String(fd.get('gender') ?? ''),
    birth_place: String(fd.get('birth_place') ?? ''),
    birth_date: String(fd.get('birth_date') ?? ''),
    religion: String(fd.get('religion') ?? ''),
    address: String(fd.get('address') ?? ''),
    village: String(fd.get('village') ?? ''),
    district: String(fd.get('district') ?? ''),
    city: String(fd.get('city') ?? ''),
    province: String(fd.get('province') ?? ''),
    postal_code: String(fd.get('postal_code') ?? ''),
    phone: String(fd.get('phone') ?? ''),
    father_name: String(fd.get('father_name') ?? ''),
    father_nik: String(fd.get('father_nik') ?? ''),
    father_occupation: String(fd.get('father_occupation') ?? ''),
    father_phone: String(fd.get('father_phone') ?? ''),
    father_income: String(fd.get('father_income') ?? ''),
    mother_name: String(fd.get('mother_name') ?? ''),
    mother_nik: String(fd.get('mother_nik') ?? ''),
    mother_occupation: String(fd.get('mother_occupation') ?? ''),
    mother_phone: String(fd.get('mother_phone') ?? ''),
    mother_income: String(fd.get('mother_income') ?? ''),
    guardian_name: String(fd.get('guardian_name') ?? ''),
    guardian_relation: String(fd.get('guardian_relation') ?? ''),
    guardian_occupation: String(fd.get('guardian_occupation') ?? ''),
    guardian_phone: String(fd.get('guardian_phone') ?? ''),
    previous_school: String(fd.get('previous_school') ?? ''),
    previous_school_npsn: String(fd.get('previous_school_npsn') ?? ''),
    graduation_year: String(fd.get('graduation_year') ?? ''),
    average_score: String(fd.get('average_score') ?? '')
  };
}

function buildDbPayload(data: z.infer<typeof spmbDraftSchema>) {
  const gradYearNum = Number.parseInt(data.graduation_year, 10);
  const avgScoreNum = Number.parseFloat(data.average_score);

  const parentData: Json = {
    father: {
      name: data.father_name,
      nik: data.father_nik,
      occupation: data.father_occupation,
      phone: data.father_phone,
      income: data.father_income
    },
    mother: {
      name: data.mother_name,
      nik: data.mother_nik,
      occupation: data.mother_occupation,
      phone: data.mother_phone,
      income: data.mother_income
    },
    guardian: {
      name: data.guardian_name,
      relation: data.guardian_relation,
      occupation: data.guardian_occupation,
      phone: data.guardian_phone
    }
  };

  return {
    wave_id: data.wave_id,
    track: data.track,
    full_name: data.full_name,
    nisn: data.nisn || null,
    nik: data.nik || null,
    gender: data.gender ? (data.gender as 'L' | 'P') : null,
    birth_place: data.birth_place || null,
    birth_date: data.birth_date || null,
    religion: data.religion || null,
    address: data.address || null,
    village: data.village || null,
    district: data.district || null,
    city: data.city || null,
    province: data.province || null,
    postal_code: data.postal_code || null,
    phone: data.phone || null,
    parent_data: parentData,
    previous_school: data.previous_school || null,
    previous_school_npsn: data.previous_school_npsn || null,
    graduation_year: Number.isInteger(gradYearNum) && gradYearNum >= 2000 && gradYearNum <= 2100 ? gradYearNum : null,
    average_score: !Number.isNaN(avgScoreNum) && avgScoreNum >= 0 && avgScoreNum <= 100 ? avgScoreNum : null
  };
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const userId = locals.user?.id;
  if (!userId || !locals.supabase) {
    throw redirect(303, '/login?next=%2Fportal%2Fdaftar');
  }

  const waveContext = await getActiveWaveContext(locals.supabase);
  const bundle = await getStudentRegistrationBundle(
    locals.supabase, userId, waveContext.activeYear?.id ?? null
  );

  const requestedStep = Number.parseInt(url.searchParams.get('step') ?? '', 10);
  if (bundle.registration?.status === 'revision_needed') redirect(303, '/portal#koreksi');
  const initialStep =
    requestedStep >= 1 && requestedStep <= 4 ? requestedStep : 1;

  return {
    bundle,
    parentData: normalizeParentData(bundle.registration?.parent_data),
    waveContext,
    initialStep
  };
};

export const actions: Actions = {
  saveDraft: async ({ request, locals }) => {
    if (!locals.supabase || !locals.user) {
      return fail(401, { error: 'Sesi autentikasi berakhir. Silakan masuk kembali.' });
    }

    const fd = await request.formData();
    const raw = extractWizardFields(fd);
    const { activeYear, waves } = await getActiveWaveContext(locals.supabase);
    if (!activeYear || fd.get('year_id') !== activeYear.id || !waves.some(w => w.id === raw.wave_id)) {
      return fail(409, { error: 'Tahun atau gelombang tidak tersedia. Muat ulang dan pilih gelombang terbuka di langkah 3.' });
    }
    const parsed = spmbDraftSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(400, {
        error: parsed.error.issues[0]?.message ?? 'Lengkapi minimal nama siswa dan gelombang.',
        fieldErrors: z.flattenError(parsed.error).fieldErrors
      });
    }

    const dbPayload = buildDbPayload(parsed.data);

    if (parsed.data.registration_id) {
      const existing = await getActiveDraft(locals.supabase, locals.user.id, parsed.data.registration_id);
      if (!existing) {
        return fail(403, { error: 'Formulir pendaftaran sudah terkunci dan tidak dapat diubah.' });
      }

      const { data: updated, error } = await locals.supabase
        .from('registrations')
        .update(dbPayload)
        .eq('id', existing.id)
        .eq('status', 'draft')
        .eq('user_id', locals.user.id)
        .select('id, registration_number')
        .single();

      if (error || !updated) {
        return fail(500, { error: error?.message ?? 'Gagal menyimpan draf pendaftaran.' });
      }

      return {
        draftSaved: true,
        registrationId: updated.id,
        registrationNumber: updated.registration_number,
        savedAt: new Date().toISOString()
      };
    }

    const { data: created, error } = await locals.supabase
      .from('registrations')
      .insert({
        ...dbPayload,
        user_id: locals.user.id,
        status: 'draft'
      })
      .select('id, registration_number')
      .single();

    if (error?.code === '23505') {
      return fail(409, { error: 'Pendaftaran sudah ada. Buka portal untuk melanjutkan.' });
    }
    if (error || !created) {
      return fail(500, { error: error?.message ?? 'Gagal membuat draf pendaftaran baru.' });
    }

    return {
      draftSaved: true,
      registrationId: created.id,
      registrationNumber: created.registration_number,
      savedAt: new Date().toISOString()
    };
  },

  submit: async ({ request, locals }) => {
    if (!locals.supabase || !locals.user) {
      return fail(401, { error: 'Sesi autentikasi berakhir. Silakan masuk kembali.' });
    }

    const fd = await request.formData();
    const raw = extractWizardFields(fd);
    const { activeYear, waves } = await getActiveWaveContext(locals.supabase);
    if (!activeYear || fd.get('year_id') !== activeYear.id || !waves.some(w => w.id === raw.wave_id)) {
      return fail(409, { error: 'Tahun atau gelombang tidak tersedia. Muat ulang dan pilih gelombang terbuka di langkah 3.' });
    }
    const parsed = spmbSubmitRequirementsSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(400, {
        error: 'Lengkapi seluruh data wajib pada Langkah 1 hingga 3 sebelum mengirim pendaftaran.',
        fieldErrors: z.flattenError(parsed.error).fieldErrors
      });
    }

    const regId = parsed.data.registration_id;
    if (!regId) {
      return fail(400, {
        error: 'Simpan draf dan unggah berkas wajib pada Langkah 4 sebelum mengirim pendaftaran.'
      });
    }

    const existing = await getActiveDraft(locals.supabase, locals.user.id, regId);
    if (!existing) {
      return fail(403, { error: 'Pendaftaran sudah dikirim atau sedang dalam proses verifikasi.' });
    }

    const { data: docs, error: docsError } = await locals.supabase
      .from('registration_documents')
      .select('doc_type, status')
      .eq('registration_id', regId);

    if (docsError) return fail(500, { error: 'Gagal memeriksa dokumen. Coba lagi.' });
    const uploadedTypes = new Set((docs ?? []).map((d) => d.doc_type));
    const requiredMissing = SPMB_DOCUMENT_SPECS.filter((s) => s.required && !uploadedTypes.has(s.type));
    if (requiredMissing.length > 0) {
      return fail(400, {
        error: `Unggah berkas wajib terlebih dahulu: ${requiredMissing.map((s) => s.label).join(', ')}.`
      });
    }

    const unfixedRevisions = (docs ?? []).filter((d) => d.status === 'revision_needed');
    if (unfixedRevisions.length > 0) {
      return fail(400, {
        error: 'Masih ada berkas berstatus Perlu Revisi. Unggah ulang berkas tersebut terlebih dahulu.'
      });
    }

    const dbPayload = buildDbPayload(parsed.data);
    const { error } = await locals.supabase
      .from('registrations')
      .update({
        ...dbPayload,
        status: 'pending_verification',
        submitted_at: new Date().toISOString(),
        verification_notes: null
      })
      .eq('id', regId)
      .eq('status', 'draft')
      .eq('user_id', locals.user.id)
      .select('id').single();

    if (error) {
      return fail(500, { error: error.message });
    }

    throw redirect(303, '/portal');
  }
};
