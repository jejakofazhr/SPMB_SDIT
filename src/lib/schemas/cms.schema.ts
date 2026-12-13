import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => val === '' || val.startsWith('/') || /^https?:\/\//i.test(val), {
    message: 'Gunakan URL diawali https:// atau path internal diawali /.'
  });

export const siteProfileSchema = z.object({
  school_name: z.string().trim().min(3, 'Nama sekolah minimal 3 karakter.').max(150),
  tagline: z.string().trim().max(240),
  principal_name: z.string().trim().max(120),
  principal_title: z.string().trim().max(120),
  principal_photo_url: optionalUrl,
  principal_quote: z.string().trim().max(300),
  principal_message: z.string().trim().max(4000),
  show_principal_message: z.boolean().default(false),
  vision: z.string().trim().max(600),
  missions_text: z.string().trim().max(4000),
  npsn: z.string().trim().max(32),
  accreditation: z.string().trim().max(64),
  curriculum: z.string().trim().max(160),
  facilities_json: z.string().trim()
});

export const heroSlideSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  eyebrow: z.string().trim().max(80),
  title: z.string().trim().min(3, 'Judul slide minimal 3 karakter.').max(160),
  subtitle: z.string().trim().max(320),
  image_url: optionalUrl.refine((val) => val.length > 0, 'URL gambar hero wajib diisi.'),
  primary_cta_label: z.string().trim().max(60),
  primary_cta_url: optionalUrl,
  secondary_cta_label: z.string().trim().max(60),
  secondary_cta_url: optionalUrl,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true)
});

export const staffMemberSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  full_name: z.string().trim().min(2, 'Nama guru atau staf minimal 2 karakter.').max(120),
  role_title: z.string().trim().min(2, 'Jabatan wajib diisi.').max(120),
  department: z.enum(['pimpinan', 'guru_kelas', 'tahfidz', 'staf']),
  photo_url: optionalUrl,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true)
});

export const publicDownloadSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(3, 'Judul dokumen minimal 3 karakter.').max(180),
  category: z.enum(['spmb', 'akademik', 'edaran']),
  file_url: optionalUrl.refine((val) => val.length > 0, 'Berkas PDF wajib diunggah atau diisi URL-nya.'),
  file_name: z.string().trim().min(3, 'Nama berkas wajib diisi.').max(220),
  file_size_bytes: z.coerce.number().int().min(0).max(52428800).default(0),
  is_active: z.boolean().default(true)
});

export const postSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(4, 'Judul berita minimal 4 karakter.').max(200),
  slug: z.string().trim().max(120),
  category: z.string().trim().min(2, 'Kategori wajib diisi.').max(60),
  excerpt: z.string().trim().max(360),
  content: z.string().trim().min(10, 'Isi artikel minimal 10 karakter.'),
  cover_image_url: optionalUrl,
  status: z.enum(['draft', 'published', 'archived'])
});

export const agendaSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(3, 'Judul agenda minimal 3 karakter.').max(180),
  slug: z.string().trim().max(120),
  description: z.string().trim().max(2000),
  location: z.string().trim().max(180),
  start_at: z.string().trim().min(1, 'Waktu mulai wajib diisi.'),
  end_at: z.string().trim(),
  status: z.enum(['upcoming', 'ongoing', 'completed']),
  is_featured: z.boolean().default(false)
});

export const programSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(3, 'Nama program minimal 3 karakter.').max(120),
  description: z.string().trim().min(6, 'Deskripsi program minimal 6 karakter.').max(400),
  icon_name: z.string().trim().min(2).max(40).default('book-open'),
  icon_theme: z.enum(['emerald', 'amber', 'teal', 'sky']).default('emerald'),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true)
});

export const achievementSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(3, 'Judul prestasi minimal 3 karakter.').max(180),
  category: z.string().trim().min(2, 'Kategori prestasi wajib diisi.').max(60),
  level: z.enum(['Sekolah', 'Kabupaten', 'Provinsi', 'Nasional', 'Internasional']),
  rank_badge: z.string().trim().min(2, 'Peringkat wajib diisi.').max(60),
  achieved_at: z.string().trim().min(1, 'Tanggal pencapaian wajib diisi.'),
  student_or_team: z.string().trim().max(140),
  description: z.string().trim().max(1200),
  image_url: optionalUrl,
  status: z.enum(['draft', 'published', 'archived'])
});

export const extracurricularSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  name: z.string().trim().min(2, 'Nama ekstrakurikuler minimal 2 karakter.').max(120),
  slug: z.string().trim().max(120),
  icon_name: z.string().trim().min(2).max(40).default('trophy'),
  icon_theme: z.enum(['emerald', 'amber', 'teal', 'sky']).default('emerald'),
  schedule: z.string().trim().max(120),
  coach_name: z.string().trim().max(120),
  description: z.string().trim().max(1200),
  image_url: optionalUrl,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true)
});

export const gallerySchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  title: z.string().trim().min(3, 'Judul galeri minimal 3 karakter.').max(180),
  type: z.enum(['photo', 'video']),
  category: z.string().trim().min(2).max(60).default('Kegiatan'),
  description: z.string().trim().max(1000),
  thumbnail_url: optionalUrl,
  media_url: optionalUrl,
  video_embed_url: optionalUrl,
  event_date: z.string().trim(),
  status: z.enum(['draft', 'published', 'archived'])
});

export const testimonialSchema = z.object({
  id: z.string().uuid().optional().or(z.literal('')),
  author_name: z.string().trim().min(2, 'Nama pemberi testimoni wajib diisi.').max(120),
  author_role: z.enum(['Orang Tua Siswa', 'Alumni', 'Siswa']),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  content: z.string().trim().min(10, 'Isi testimoni minimal 10 karakter.').max(800),
  is_featured: z.boolean().default(true),
  status: z.enum(['draft', 'published', 'archived'])
});

export const siteSettingsAdminSchema = z.object({
  school_name: z.string().trim().min(3, 'Nama sekolah minimal 3 karakter.').max(150),
  tagline: z.string().trim().max(240),
  logo_url: optionalUrl,
  address: z.string().trim().max(400),
  email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, {
    message: 'Format email sekolah tidak valid.'
  }),
  phone: z.string().trim().max(40),
  whatsapp_number: z.string().trim().max(40),
  cta_eyebrow: z.string().trim().max(80),
  cta_title: z.string().trim().max(180),
  cta_subtitle: z.string().trim().max(320),
  instagram: optionalUrl,
  facebook: optionalUrl,
  youtube: optionalUrl,
  tiktok: optionalUrl
});

export const userRoleUpdateSchema = z.object({
  profile_id: z.string().uuid('ID pengguna tidak valid.'),
  role: z.enum(['student', 'editor', 'verifier', 'admin'])
});
