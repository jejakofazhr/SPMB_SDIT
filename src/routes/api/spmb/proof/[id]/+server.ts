import { error } from '@sveltejs/kit';
import { PUBLIC_APP_URL } from '$app/env/public';
import { getSiteSettings } from '#lib/server/services/cms.service';
import { generateRegistrationProofPdf } from '#lib/server/services/pdf.service';
import { SPMB_PRIVATE_BUCKET } from '#lib/server/services/private-storage.service';
import { normalizeParentData } from '#lib/server/services/spmb.service';
import { SPMB_STAFF_ROLES } from '#lib/server/supabase';
import type { AcademicYear } from '#lib/types/database.types';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params, url, fetch }) => {
  if (!locals.supabase || !locals.user) {
    throw error(401, 'Silakan masuk terlebih dahulu untuk mengunduh kartu bukti pendaftaran.');
  }

  const { data: registration, error: regError } = await locals.supabase
    .from('registrations')
    .select('*')
    .eq('id', params.id)
    .maybeSingle();

  if (regError) error(500, 'Gagal membaca pendaftaran.');
  if (!registration) {
    throw error(404, 'Data pendaftaran tidak ditemukan.');
  }

  const role = locals.profile?.role;
  const isOwner = registration.user_id === locals.user.id;
  const isStaff = Boolean(role && SPMB_STAFF_ROLES.includes(role));

  if (!isOwner && !isStaff) {
    throw error(403, 'Anda tidak memiliki izin mengunduh kartu pendaftaran ini.');
  }

  if (registration.status === 'draft') {
    throw error(400, 'Kartu bukti hanya tersedia setelah formulir pendaftaran dikirim.');
  }

  const [settings, waveRes, photoDocRes] = await Promise.all([
    getSiteSettings(locals.supabase),
    locals.supabase.from('registration_waves').select('*').eq('id', registration.wave_id).maybeSingle(),
    locals.supabase
      .from('registration_documents')
      .select('storage_path, mime_type')
      .eq('registration_id', registration.id)
      .eq('doc_type', 'pas_foto')
      .maybeSingle()
  ]);

  let academicYear: AcademicYear | null = null;
  if (waveRes.data) {
    const yearRes = await locals.supabase
      .from('academic_years')
      .select('*')
      .eq('id', waveRes.data.academic_year_id)
      .maybeSingle();
    academicYear = yearRes.data ?? null;
  }

  if (!academicYear || !waveRes.data) error(500, 'Gagal membaca tahun ajaran dan gelombang asli.');

  let photoBytes: Uint8Array | null = null;
  let photoMimeType: string | null = null;
  if (
    photoDocRes.data &&
    (photoDocRes.data.mime_type === 'image/jpeg' || photoDocRes.data.mime_type === 'image/png')
  ) {
    const { data: blob } = await locals.supabase.storage
      .from(SPMB_PRIVATE_BUCKET)
      .download(photoDocRes.data.storage_path);
    if (blob) {
      photoBytes = new Uint8Array(await blob.arrayBuffer());
      photoMimeType = photoDocRes.data.mime_type;
    }
  }

  let logoBytes: Uint8Array | null = null;
  let logoMimeType: string | null = null;
  if (settings.logoUrl) {
    try {
      const logoRes = await fetch(settings.logoUrl);
      const contentType = logoRes.headers.get('content-type') ?? '';
      if (logoRes.ok && (contentType.includes('image/png') || contentType.includes('image/jpeg'))) {
        logoBytes = new Uint8Array(await logoRes.arrayBuffer());
        logoMimeType = contentType.includes('image/jpeg') ? 'image/jpeg' : 'image/png';
      }
    } catch {
      logoBytes = null;
    }
  }

  const baseUrl = (PUBLIC_APP_URL || url.origin).replace(/\/+$/, '');
  const verifyUrl = `${baseUrl}/verifikasi/${encodeURIComponent(registration.registration_number)}`;

  const pdfBytes = await generateRegistrationProofPdf({
    registration,
    parentData: normalizeParentData(registration.parent_data),
    wave: waveRes.data ?? null,
    academicYear,
    schoolName: settings.schoolName,
    schoolAddress: settings.address,
    verifyUrl,
    photoBytes,
    photoMimeType,
    logoBytes,
    logoMimeType
  });

  const safeFileNo = registration.registration_number.replace(/[^A-Za-z0-9-_]/g, '');
  return new Response(Buffer.from(pdfBytes), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `inline; filename="Kartu-${safeFileNo}.pdf"`,
      'cache-control': 'private, no-store'
    }
  });
};
