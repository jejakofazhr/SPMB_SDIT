# ARSITEKTUR.md — Portal Profil Sekolah & SPMB (SvelteKit + Supabase + Vercel)

Dokumen ini menjelaskan cetak biru teknis untuk membangun **Portal Profil Sekolah (CMS)** dan **Sistem Penerimaan Murid Baru (SPMB)** menggunakan **SvelteKit (Svelte 5)**, **Supabase** (Database, Auth, Storage), dan **Vercel** sebagai *hosting* produksi.

---

## 1. Ringkasan Tech Stack

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework & UI** | SvelteKit (Svelte 5), TypeScript, Tailwind CSS v4, `shadcn-svelte`, `@lucide/svelte` | Performa tinggi, SSR bawaan untuk SEO profil sekolah, dan ekosistem komponen yang konsisten dengan `design.md`. |
| **Database** | Supabase (PostgreSQL) | Relasional penuh untuk data CMS dan SPMB, dilengkapi **Row Level Security (RLS)** langsung di level database. |
| **Auth & Session** | Supabase Auth + `@supabase/ssr` | Manajemen sesi berbasis *HTTP-only cookies* yang aman untuk SSR SvelteKit, mendukung *email verification* & *reset password*. |
| **File Storage** | Supabase Storage | Pemisahan tegas antara *Public Bucket* (aset CMS) dan *Private Bucket* (dokumen sensitif SPMB via *Signed URL*). |
| **Validasi & Form** | Zod + `sveltekit-superforms` | Satu skema validasi dipakai bersama di klien dan server (*Zero-Duplication*). |
| **PDF & Excel** | `pdf-lib` + `qrcode` (PDF), `exceljs` (Excel) | Ringan dan kompatibel penuh dengan *Vercel Serverless Functions* tanpa perlu *headless browser* (Puppeteer). |
| **Email Notifikasi** | Resend (via Server Action / Edge Function) | Pengiriman email status SPMB yang andal dengan *deliverability* tinggi. |
| **Deployment** | Vercel (`@sveltejs/adapter-vercel`) | *Zero-config deployment*, *Edge/Serverless Functions*, dan *Preview Deployments* otomatis per *branch*. |

---

## 2. Struktur Direktori Proyek (Zero-Duplication)

Menggunakan **Route Groups** SvelteKit (`(public)`, `(auth)`, `(spmb)`, `(admin)`) untuk memisahkan *layout* dan *guard* akses tanpa mengubah struktur URL.

```text
src/
├── hooks.server.ts                 # Inisialisasi Supabase SSR Client & Auth Guard global
├── app.css                         # Design Tokens Emerald Academic (design.md)
├── lib/
│   ├── config/
│   │   ├── navigation.ts           # Menu publik & sidebar admin (Single Source of Truth)
│   │   └── status-registry.ts      # Pemetaan status CMS & SPMB -> warna, label, ikon
│   ├── schemas/                    # Skema Zod tunggal (dipakai Create, Edit, & Server Action)
│   │   ├── cms.schema.ts           # Validasi Berita, Agenda, Prestasi, Ekskul, Galeri, dll.
│   │   └── spmb.schema.ts          # Validasi 4 langkah Wizard SPMB & Verifikasi Admin
│   ├── server/                     # Kode eksklusif sisi server (tidak pernah bocor ke klien)
│   │   ├── supabase.ts             # Helper Admin Client (Service Role - hanya untuk tugas khusus)
│   │   ├── services/
│   │   │   ├── cms.service.ts      # Query & mutasi terpusat untuk seluruh modul CMS
│   │   │   ├── spmb.service.ts     # Logika pendaftaran, nomor registrasi, & state transition
│   │   │   ├── storage.service.ts  # Abstraksi upload publik & signed URL privat
│   │   │   ├── pdf.service.ts      # Generator Kartu Bukti Pendaftaran PDF + QR Code
│   │   │   └── mail.service.ts     # Pengirim notifikasi email perubahan status SPMB
│   ├── types/
│   │   └── database.types.ts       # Auto-generated dari `supabase gen types typescript`
│   ├── utils/
│   │   ├── cn.ts                   # Tailwind class merger
│   │   └── format.ts               # Format tanggal ID, angka, ukuran file, URL WA
│   └── components/
│       ├── ui/                     # Layer 1: Primitif shadcn-svelte
│       ├── shared/                 # Layer 2: SectionHeader, SmartImage, StatusBadge, DataTable, MediaUploader
│       └── modules/                # Layer 3: public/, spmb/, admin/
└── routes/
    ├── (public)/                   # Layout: Navbar + Footer + WhatsApp FAB
    │   ├── +layout.svelte
    │   ├── +page.svelte            # Beranda (11 section profil sekolah)
    │   ├── profil/                 # /profil (Visi-Misi, Kurikulum, Akreditasi, Fasilitas)
    │   ├── guru/                   # /guru (Direktori Guru & Staf dengan filter bidang)
    │   ├── berita/                 # /berita & /berita/[slug]
    │   ├── agendas/                # /agendas (filter bulan, status, export .ics)
    │   ├── prestasi/               # /prestasi
    │   ├── ekstrakurikuler/        # /ekstrakurikuler
    │   ├── galeri/                 # /galeri (Tab Foto & Video)
    │   ├── unduhan/                # /unduhan (Pusat Unduhan PDF resmi sekolah)
    │   └── spmb/                   # /spmb (Info kuota real-time, alur, syarat)
    ├── (auth)/                     # Layout minimalis terpusat
    │   ├── login/
    │   ├── register/
    │   └── forgot-password/
    ├── (spmb)/                     # Guard: Role `student`
    │   └── portal/
    │       ├── +page.svelte        # Dashboard Status Tracker & Unduh Bukti PDF
    │       └── daftar/             # Multi-Step Registration Wizard (draf dan pengiriman awal)
    ├── (admin)/                    # Guard: Role `editor`, `verifier`, `admin`
    │   └── admin/
    │       ├── +layout.svelte      # AdminShell + Sidebar + Command Palette (Ctrl+K)
    │       ├── +page.svelte        # Bento Overview Dashboard
    │       ├── cms/                # profil (hero/visi/sambutan/program/stats), guru, berita, agendas, prestasi, ekskul, galeri, unduhan, testimoni, media
    │       ├── spmb/               # tahun-ajaran, pendaftar, pendaftar/[id] (Split-Screen Verifier)
    │       └── settings/           # Identitas sekolah, kontak WA, manajemen user (Role: admin)
    └── api/
        ├── spmb/proof/[id]/        # Endpoint generate & download PDF + QR Code
        ├── spmb/export/            # Endpoint export Excel (.xlsx) terfilter
        └── storage/signed-url/     # Endpoint generate Signed URL dokumen privat SPMB
```

---

## 3. Arsitektur Database (Supabase PostgreSQL)

Seluruh tabel menggunakan `uuid` sebagai *primary key* dan dilengkapi `created_at` serta `updated_at`. Skema dibagi menjadi tiga domain: **Core/Auth**, **CMS Profil Sekolah**, dan **SPMB**.

### A. Domain Core & Pengaturan Situs
* **`profiles`** *(terhubung 1:1 dengan `auth.users` via trigger)*: `id (uuid, PK)`, `full_name`, `email`, `phone`, `role (enum: student | editor | verifier | admin)`, `avatar_url`.
* **`site_settings`**: `key (text, PK)`, `value (jsonb)` : menyimpan identitas sekolah, logo, alamat, nomor WhatsApp CS, tautan sosmed, data *Profil Sekolah* (visi, misi, akreditasi, kurikulum, daftar fasilitas), dan *Sambutan Kepala Sekolah* (foto, nama, jabatan, kutipan, isi).

### B. Domain CMS Profil Sekolah
* **`hero_slides`**: `id`, `eyebrow`, `title`, `subtitle`, `image_url`, `primary_cta_label`, `primary_cta_href`, `secondary_cta_label`, `secondary_cta_href`, `sort_order`, `is_active`.
* **`staff_members`** *(Guru & Staf)*: `id`, `full_name`, `role_title`, `department (enum: pimpinan | guru_kelas | tahfidz | staf)`, `photo_url`, `sort_order`, `is_active`.
* **`public_downloads`** *(Pusat Unduhan)*: `id`, `title`, `category (enum: spmb | akademik | edaran)`, `file_url`, `file_name`, `file_size_bytes`, `published_at`, `is_active`.
* **`posts`** *(Berita & Artikel)*: `id`, `title`, `slug (unique)`, `excerpt`, `content`, `thumbnail_url`, `category`, `status (draft | published | archived)`, `published_at`, `author_id (FK -> profiles)`.
* **`agendas`**: `id`, `title`, `description`, `location`, `start_at`, `end_at`, `status (upcoming | ongoing | completed)`, `is_featured`.
* **`school_programs`** *(Program Unggulan)*: `id`, `title`, `description`, `icon_name`, `color_theme (emerald | amber | teal | sky)`, `sort_order`.
* **`school_stats`** *(Pita Statistik)*: `id`, `label`, `value_text (mis. "1,250+")`, `icon_name`, `sort_order`.
* **`achievements`** *(Prestasi)*: `id`, `title`, `level (sekolah | kabupaten | provinsi | nasional | internasional)`, `category`, `achieved_at`, `image_url`, `description`.
* **`extracurriculars`**: `id`, `name`, `icon_name`, `schedule`, `coach_name`, `description`, `image_url`.
* **`galleries`**: `id`, `type (photo | video)`, `title`, `description`, `media_url` *(URL foto atau embed YouTube)*, `thumbnail_url`, `album_name`, `taken_at`.
* **`testimonials`**: `id`, `author_name`, `author_role (Alumni | Orang Tua | Siswa)`, `rating (1-5)`, `quote`, `is_published`.
* **`media_library`**: `id`, `file_name`, `storage_path`, `public_url`, `mime_type`, `file_size`, `uploaded_by (FK -> profiles)`.

### C. Domain SPMB (Penerimaan Murid Baru)
* **`academic_years`**: `id`, `name (mis. "2026/2027")`, `is_active (boolean)`, `archived_at`, `total_quota (int)`.
* **`registration_waves`**: `id`, `academic_year_id (FK)`, `name (mis. "Gelombang 1")`, `start_at`, `end_at`, `quota (int)`, `is_active (boolean)`.
* **`registrations`**:
  * `id`, `registration_number (unique, mis. "SPMB-2026-0001")`, `user_id (FK -> profiles)`, `wave_id (FK -> registration_waves)`.
  * `track (enum: reguler | prestasi | afirmasi | zonasi)`.
  * `status (enum: draft | pending_verification | revision_needed | verified | accepted | rejected)`.
  * Biodata siswa dan sekolah disimpan per kolom, data keluarga dalam `parent_data` (JSONB).
  * `submitted_at`, `verified_by (FK -> profiles)`, `verified_at`, `verification_notes`.
* **`registration_documents`**:
  * `id`, `registration_id (FK)`, `doc_type (pas_foto | kk | akta | ijazah | sertifikat)`.
  * `storage_path (text)` *(path di private bucket)*, `file_name`, `mime_type`, `size_bytes`.
  * `status (pending_verification | verified | revision_needed | rejected)`, `revision_note (text)`.
* **`registration_logs`** *(Audit Trail)*:
  * `id`, `registration_id (FK)`, `changed_by (FK -> profiles)`, `from_status`, `to_status`, `note`, `created_at`.

---

## 4. Keamanan, Autentikasi & RBAC

Keamanan diterapkan berlapis (*Defense in Depth*): **SvelteKit Server Hooks** melindungi rute, dan **Supabase RLS** melindungi data langsung di level baris database.

### A. Alur Autentikasi (`src/hooks.server.ts`)
1. Setiap *request* membuat `event.locals.supabase` menggunakan `createServerClient` dari `@supabase/ssr`.
2. Memanggil `safeGetSession()` (memverifikasi JWT lewat `supabase.auth.getUser()`, bukan hanya `getSession()` agar aman dari *spoofing*).
3. **Route Guard:**
   * `/portal/*` → Wajib *login* dengan role `student`.
   * `/admin/*` → Wajib *login* dengan role `editor`, `verifier`, atau `admin`.
   * `/admin/spmb/*` → Hanya `verifier` dan `admin`.
   * `/admin/settings/*` → Hanya `admin`.

### B. Kebijakan Row Level Security (RLS) Inti
* **Tabel CMS (`posts`, `agendas`, `galleries`, `staff_members`, `public_downloads`, dll.):**
  * `SELECT`: Terbuka untuk publik (khusus `posts` hanya yang `status = 'published'`, `staff_members` & `public_downloads` hanya yang `is_active = true`).
  * `INSERT / UPDATE / DELETE`: Hanya role `editor` dan `admin`.
* **Tabel SPMB (`registrations`, `registration_documents`):**
  * `student`: Hanya bisa `SELECT` dan `INSERT/UPDATE` baris miliknya sendiri (`auth.uid() = user_id`), dan `UPDATE` otomatis diblokir oleh RLS jika `status IN ('verified', 'accepted', 'rejected')`.
  * `verifier` & `admin`: Membaca riwayat sesuai hak akses dan memeriksa pendaftaran tahun aktif. Pemicu PostgreSQL menolak perubahan arsip dan pembaruan langsung selama koreksi.

---

## 5. Arsitektur Penyimpanan Media & Dokumen

Menggunakan dua *bucket* terpisah di **Supabase Storage** untuk menjaga performa publik sekaligus privasi dokumen siswa:

| Bucket | Visibilitas | Isi & Penggunaan | Mekanisme Akses |
| :--- | :--- | :--- | :--- |
| **`cms-public`** | **Public** | Foto berita, hero banner, profil & fasilitas, foto guru/staf, prestasi, galeri kegiatan, dokumen PDF Pusat Unduhan, dan logo sekolah. | URL publik langsung + *CDN caching* via komponen `SmartImage.svelte` / tautan unduh publik. |
| **`spmb-private`** | **Private** | Pas foto, Kartu Keluarga, Akta Kelahiran, Ijazah/SKL, Sertifikat. | **Wajib Signed URL** (berlaku 5 menit) yang di-generate oleh `/api/storage/signed-url` setelah verifikasi kepemilikan (`user_id`) atau role `verifier`. |

---

## 6. Alur Data & State Machine SPMB

### Pendaftaran tahunan dan koreksi

Gunakan [migrasi](../supabase/migrations/) berurutan. Dua migrasi awal diikuti tiga tambahan berikut.

1. **20261213000001_spmb_year.sql** mengaitkan pendaftaran ke tahun melalui gelombang. Aktivasi dan pengarsipan memakai satu transaksi. Tahun nonaktif yang sudah berisi pendaftaran dianggap arsip tanpa penulisan ulang. Penguncian di database mencegah draf ganda lintas gelombang dan memeriksa jadwal WIB serta kuota tahun dan gelombang saat pengiriman awal. Draf dan penolakan tidak memakai kursi.
2. **20261213000002_spmb_availability.sql** menyajikan tahun aktif dan ketersediaan gelombang lewat `spmb_availability`. Layanan SPMB membatasi daftar serta laporan berdasarkan ID tahun dan gelombang, termasuk saat nama gelombang berulang.
3. **20261213000003_spmb_corrections.sql** menambah `spmb_corrections` dan RPC `apply_spmb_correction`. Satu permintaan terbuka per pendaftaran menyimpan kolom, alasan berkas, catatan, versi, pelaku, waktu, usulan dan pembatalan. Versi bertambah lintas putaran sehingga tab lama tidak dapat menimpa perubahan.

Draf di `/portal/daftar` masuk ke `pending_verification` pada pengiriman awal. Panel panitia membuka `revision_needed` atau mengonfirmasi permintaan lama. Aksi di `/portal` memvalidasi usulan dengan Zod dan memakai klien sesi. Simpan mempertahankan status. Kirim ulang menggabungkan hanya butir terpilih termasuk subkolom keluarga, mengganti metadata dokumen, lalu menutup putaran dan kembali ke antrean dalam satu transaksi. Pembatalan membuang usulan, mengembalikan berkas terkait untuk diperiksa dan mencatat alasan. Keduanya mempertahankan nomor, waktu awal dan kuota.

`private-storage.service.ts` mengunggah objek privat ke jalur baru sebelum mencatat metadata. Pembersihan objek lama dilakukan sesudah perubahan berhasil dan kebijakan Storage memeriksa referensi serta tahun. Gangguan dapat menyisakan objek tanpa referensi. Pemicu database mencatat status. Setelah transaksi pembukaan atau pembatalan, `correction.service.ts` meminta `mail.service.ts` mengirim pemberitahuan tanpa rincian sensitif. Pemanggilan RPC langsung melewati tahap email dan pembersihan aplikasi.

---

## 7. Integrasi Layanan di Vercel

* **Bukti Pendaftaran PDF + QR Code (`/api/spmb/proof/[id]`):** Menggunakan `pdf-lib` untuk menggambar layout kartu resmi dan `qrcode` untuk menyematkan QR yang mengarah ke halaman verifikasi nomor registrasi. Berjalan cepat di *Vercel Serverless Function* tanpa batas memori tinggi.
* **Ekspor Excel (`/api/spmb/export`):** Menggunakan `exceljs` untuk men-stream file `.xlsx` berdasarkan parameter query filter aktif (`wave_id`, `track`, `status`).
* **Optimasi Performa Halaman Publik:** Halaman publik seperti Beranda, Berita, dan Agenda memanfaatkan *HTTP Cache-Control* (`s-maxage=60, stale-while-revalidate=300`) di Vercel Edge Network agar waktu muat instan sekaligus tetap segar saat admin memublikasikan konten baru.

---

## 8. Environment Variables (Vercel & Lokal)

Simpan di `.env` (lokal) dan *Project Settings → Environment Variables* (Vercel):

```env
# Public (aman diekspos ke browser)
PUBLIC_SUPABASE_URL="https://xxxx.supabase.co"
PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOi..."
PUBLIC_APP_URL="https://namasekolah.sch.id"

# Private (eksklusif server SvelteKit / Vercel)
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOi..."
RESEND_API_KEY="re_xxxxxxxxx"
MAIL_FROM="SPMB Sekolah <spmb@namasekolah.sch.id>"
```

---

## 9. Urutan Eksekusi Teknis

1. **Setup Supabase:** Buat proyek Supabase, jalankan migrasi SQL untuk skema tabel + RLS + *bucket* (`cms-public`, `spmb-private`), lalu jalankan `supabase gen types typescript` ke `src/lib/types/database.types.ts`.
2. **Setup SvelteKit & Design System:** Inisialisasi SvelteKit (`@sveltejs/adapter-vercel`), Tailwind v4, `shadcn-svelte`, `@lucide/svelte`, dan terapkan `design.md`.
3. **Auth & Guard:** Pasang `@supabase/ssr`, tulis `hooks.server.ts`, dan bangun halaman `/login`, `/register`, serta proteksi rute `/portal` dan `/admin`.
4. **Implementasi Bertahap:** Ikuti urutan *Milestone 2–4* pada `PRD.md` dengan disiplin satu skema Zod dan komponen Layer 2 (`DataTable`, `MediaUploader`, `SmartImage`) lintas modul.