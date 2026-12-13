import { z } from 'zod';
import type { DocumentType, Registration, SelectionTrack, SpmbCorrection } from '#lib/types/database.types';

export interface SpmbDocumentSpec {
  type: DocumentType;
  label: string;
  description: string;
  required: boolean;
  accept: string;
}

export const SPMB_DOCUMENT_SPECS: readonly SpmbDocumentSpec[] = [
  {
    type: 'pas_foto',
    label: 'Pas Foto Calon Siswa',
    description: 'Foto formal terbaru berlatar belakang polos (JPG, PNG, atau WebP, maks. 5 MB).',
    required: true,
    accept: 'image/jpeg,image/png,image/webp'
  },
  {
    type: 'kk',
    label: 'Kartu Keluarga (KK)',
    description: 'Scan atau foto jelas Kartu Keluarga asli (JPG, PNG, atau PDF, maks. 5 MB).',
    required: true,
    accept: 'image/jpeg,image/png,image/webp,application/pdf'
  },
  {
    type: 'akta_kelahiran',
    label: 'Akta Kelahiran',
    description: 'Scan atau foto Akta Kelahiran calon siswa (JPG, PNG, atau PDF, maks. 5 MB).',
    required: true,
    accept: 'image/jpeg,image/png,image/webp,application/pdf'
  },
  {
    type: 'ijazah_skl',
    label: 'Ijazah / SKL TK atau RA',
    description: 'Opsional saat pendaftaran awal, dapat dilampirkan bila sudah diterbitkan.',
    required: false,
    accept: 'image/jpeg,image/png,image/webp,application/pdf'
  },
  {
    type: 'sertifikat_prestasi',
    label: 'Sertifikat Prestasi',
    description: 'Opsional, dianjurkan untuk pendaftar jalur Prestasi.',
    required: false,
    accept: 'image/jpeg,image/png,image/webp,application/pdf'
  },
  {
    type: 'kip_pkh',
    label: 'Kartu KIP / PKH / Surat Afirmasi',
    description: 'Opsional, khusus pendaftar jalur Afirmasi.',
    required: false,
    accept: 'image/jpeg,image/png,image/webp,application/pdf'
  }
];

export const SELECTION_TRACK_META: Record<SelectionTrack, { label: string; description: string }> = {
  reguler: {
    label: 'Reguler',
    description: 'Jalur umum untuk seluruh calon peserta didik baru.'
  },
  prestasi: {
    label: 'Prestasi',
    description: 'Calon peserta didik dengan bukti capaian akademik, tahfidz, atau lomba.'
  },
  afirmasi: {
    label: 'Afirmasi',
    description: 'Calon peserta didik dari keluarga penerima manfaat (KIP/PKH).'
  },
  zonasi: {
    label: 'Zonasi',
    description: 'Calon peserta didik yang berdomisili di sekitar lingkungan sekolah.'
  }
};

export const academicYearSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal('')),
    name: z.string().trim().min(4, 'Nama tahun ajaran wajib diisi, mis. 2026/2027.').max(30),
    start_date: z.string().trim().min(1, 'Tanggal mulai wajib diisi.'),
    end_date: z.string().trim().min(1, 'Tanggal selesai wajib diisi.'),
    total_quota: z.coerce.number().int().min(1, 'Kuota minimal 1 siswa.').max(5000),
    is_active: z.boolean().default(false)
  })
  .refine((data) => new Date(data.end_date) > new Date(data.start_date), {
    message: 'Tanggal selesai harus setelah tanggal mulai.',
    path: ['end_date']
  });

export const registrationWaveSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal('')),
    academic_year_id: z.string().uuid('Pilih tahun ajaran terlebih dahulu.'),
    name: z.string().trim().min(2, 'Nama gelombang wajib diisi.').max(80),
    description: z.string().trim().max(400),
    start_at: z.string().trim().min(1, 'Waktu buka gelombang wajib diisi.'),
    end_at: z.string().trim().min(1, 'Waktu tutup gelombang wajib diisi.'),
    quota: z.coerce.number().int().min(1, 'Kuota gelombang minimal 1 siswa.').max(5000),
    registration_fee: z.coerce.number().min(0, 'Biaya tidak boleh negatif.').max(100000000).default(0),
    is_active: z.boolean().default(true)
  })
  .refine((data) => new Date(data.end_at) > new Date(data.start_at), {
    message: 'Waktu tutup harus setelah waktu buka.',
    path: ['end_at']
  });

export const spmbDraftSchema = z.object({
  registration_id: z.string().uuid().optional().or(z.literal('')),
  wave_id: z.string().uuid('Pilih gelombang pendaftaran aktif.'),
  track: z.enum(['reguler', 'prestasi', 'afirmasi', 'zonasi']).default('reguler'),
  full_name: z.string().trim().min(2, 'Nama lengkap calon siswa minimal 2 karakter.').max(120),
  nisn: z.string().trim().max(20),
  nik: z.string().trim().max(20),
  gender: z.enum(['L', 'P', '']).default(''),
  birth_place: z.string().trim().max(80),
  birth_date: z.string().trim(),
  religion: z.string().trim().max(40),
  address: z.string().trim().max(300),
  village: z.string().trim().max(80),
  district: z.string().trim().max(80),
  city: z.string().trim().max(80),
  province: z.string().trim().max(80),
  postal_code: z.string().trim().max(12),
  phone: z.string().trim().max(24),
  father_name: z.string().trim().max(120),
  father_nik: z.string().trim().max(20),
  father_occupation: z.string().trim().max(80),
  father_phone: z.string().trim().max(24),
  father_income: z.string().trim().max(60),
  mother_name: z.string().trim().max(120),
  mother_nik: z.string().trim().max(20),
  mother_occupation: z.string().trim().max(80),
  mother_phone: z.string().trim().max(24),
  mother_income: z.string().trim().max(60),
  guardian_name: z.string().trim().max(120),
  guardian_relation: z.string().trim().max(60),
  guardian_occupation: z.string().trim().max(80),
  guardian_phone: z.string().trim().max(24),
  previous_school: z.string().trim().max(140),
  previous_school_npsn: z.string().trim().max(20),
  graduation_year: z.string().trim().max(4),
  average_score: z.string().trim().max(8)
});

export const spmbSubmitRequirementsSchema = spmbDraftSchema.extend({
  full_name: z.string().trim().min(3, 'Nama lengkap calon siswa minimal 3 karakter.'),
  nik: z.string().trim().regex(/^[0-9]{16}$/, 'NIK calon siswa wajib 16 digit angka.'),
  gender: z.enum(['L', 'P'], { message: 'Pilih jenis kelamin calon siswa.' }),
  birth_place: z.string().trim().min(2, 'Tempat lahir wajib diisi.'),
  birth_date: z.string().trim().min(1, 'Tanggal lahir wajib diisi.'),
  religion: z.string().trim().min(2, 'Agama wajib diisi.'),
  address: z.string().trim().min(6, 'Alamat lengkap minimal 6 karakter.'),
  father_name: z.string().trim().min(2, 'Nama ayah wajib diisi.'),
  mother_name: z.string().trim().min(2, 'Nama ibu wajib diisi.'),
  father_phone: z
    .string()
    .trim()
    .regex(/^(08|628|\+628)[0-9]{7,13}$/, 'Nomor WhatsApp ayah/orang tua wajib valid (08 atau 628).'),
  previous_school: z.string().trim().min(2, 'Asal sekolah (TK/RA/PAUD) wajib diisi.')
});

export const documentReviewSchema = z
  .object({
    document_id: z.string().uuid('ID dokumen tidak valid.'),
    status: z.enum(['verified', 'revision_needed', 'rejected']),
    revision_note: z.string().trim().max(400)
  })
  .refine(
    (data) => data.status === 'verified' || data.revision_note.length >= 3,
    {
      message: 'Tuliskan alasan atau catatan revisi minimal 3 karakter.',
      path: ['revision_note']
    }
  );

export const registrationDecisionSchema = z
  .object({
    status: z.enum(['verified', 'accepted', 'rejected']),
    verification_notes: z.string().trim().max(600)
  })
  .refine(
    (data) =>
      data.status === 'verified' ||
      data.status === 'accepted' ||
      data.verification_notes.length >= 3,
    {
      message: 'Catatan verifikator wajib diisi untuk status Ditolak.',
      path: ['verification_notes']
    }
  );

export type SpmbDraftInput = z.infer<typeof spmbDraftSchema>;

// Only visible wizard inputs. The SQL allowlist is checked against these keys in tests.
export const CORRECTION_FIELDS: Record<string, string> = {
  full_name: 'Nama lengkap',
  nik: 'NIK siswa',
  nisn: 'NISN',
  gender: 'Jenis kelamin',
  religion: 'Agama',
  birth_place: 'Tempat lahir',
  birth_date: 'Tanggal lahir',
  address: 'Alamat lengkap',
  village: 'Desa / kelurahan',
  district: 'Kecamatan',
  city: 'Kota / kabupaten',
  province: 'Provinsi',
  postal_code: 'Kode pos',
  phone: 'Nomor telepon',
  father_name: 'Nama ayah',
  father_phone: 'Nomor WhatsApp ayah',
  father_occupation: 'Pekerjaan ayah',
  father_income: 'Penghasilan ayah',
  mother_name: 'Nama ibu',
  mother_phone: 'Nomor telepon ibu',
  mother_occupation: 'Pekerjaan ibu',
  mother_income: 'Penghasilan ibu',
  guardian_name: 'Nama wali',
  guardian_relation: 'Hubungan wali',
  guardian_occupation: 'Pekerjaan wali',
  guardian_phone: 'Nomor telepon wali',
  previous_school: 'Asal sekolah',
  previous_school_npsn: 'NPSN asal sekolah',
  graduation_year: 'Tahun lulus',
  average_score: 'Nilai rata-rata'
};

export function correctionValues(registration: Registration): Record<string, string> {
  const parents = registration.parent_data as Record<string, Record<string, unknown>> | null;
  return Object.fromEntries(Object.keys(CORRECTION_FIELDS).map(key => {
    const [member, attr] = key.split('_');
    const value = ['father', 'mother', 'guardian'].includes(member)
      ? parents?.[member]?.[attr]
      : registration[key as keyof Registration];
    return [key, String(value ?? '')];
  }));
}

export function correctionFieldValid(key: string, candidate: string) {
  if (!Object.hasOwn(CORRECTION_FIELDS, key)) return false;
  const value = candidate.trim();
  if (key === 'graduation_year' && value && !/^(20\d\d|2100)$/.test(value)) return false;
  if (key === 'average_score' && value && (!/^\d{1,3}(\.\d{1,2})?$/.test(value) || Number(value)>100)) return false;
  if (key === 'birth_date' && !z.iso.date().safeParse(value).success) return false;
  if (key === 'nisn' && value.length>10) return false;
  return spmbDraftSchema.shape[key as keyof SpmbDraftInput].safeParse(value).success &&
    spmbSubmitRequirementsSchema.shape[key as keyof SpmbDraftInput].safeParse(value).success;
}

export function correctionFieldComplete(key: string, candidate: string, original: string) {
  const value = candidate.trim();
  if (key === 'average_score' && original && value && Number(value) === Number(original)) return false;
  return value !== original.trim() && correctionFieldValid(key, value);
}

export function correctionProgress(
  registration: Registration, round: SpmbCorrection,
  values = round.changes, uploads = round.uploads
) {
  const original = correctionValues(registration);
  const editableKeys = [...round.fields, ...Object.keys(round.documents)];
  const missing = editableKeys.filter(key => round.fields.includes(key)
    ? !correctionFieldComplete(key, values[key] ?? original[key], original[key])
    : !uploads[key]);
  return { editableKeys, missing };
}
