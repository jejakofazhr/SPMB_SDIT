# PRD.md — Website Profil Sekolah & Sistem Penerimaan Murid Baru (SPMB)

## 1. Ringkasan Eksekutif

Proyek ini adalah pembangunan ulang aplikasi profil sekolah dan penerimaan siswa baru secara menyeluruh menggunakan **SvelteKit (Svelte 5)**, **TypeScript**, **Tailwind CSS v4**, **shadcn-svelte**, dan **Lucide Icons**. Aplikasi menggabungkan dua fungsi utama dalam satu platform terpadu:

1. **Portal Profil Sekolah (CMS Dinamis):** Memungkinkan sekolah memublikasikan dan mengelola seluruh informasi kelembagaan secara mandiri (Hero Banner, Profil Sekolah & Visi-Misi, Sambutan Kepala Sekolah, Guru & Staf, Berita, Agenda, Program Unggulan, Statistik, Prestasi, Ekstrakurikuler, Galeri Foto & Video, Pusat Unduhan PDF, serta Testimoni).
2. **Sistem Penerimaan Murid Baru (SPMB):** Menggantikan sistem pendaftaran lama dengan alur pendaftaran *multi-step wizard*, unggah dokumen privat yang aman, pelacakan status *real-time*, kartu bukti pendaftaran PDF ber-QR Code, serta ruang kerja verifikasi admin berlayar belah (*split-screen*).

---

## 2. Tujuan & Metrik Keberhasilan

* **Pengalaman Pendaftaran Tanpa Hambatan:** Memangkas waktu pengisian formulir pendaftaran dan mengurangi kesalahan unggah berkas melalui *multi-step wizard* dengan simpan draf otomatis.
* **Kemandirian Konten Sekolah:** Admin sekolah dapat memperbarui seluruh konten beranda, mengunggah galeri, dan mengelola jadwal gelombang SPMB tanpa menyentuh kode program.
* **Kecepatan Verifikasi Admin:** Mempercepat proses verifikasi berkas pendaftar melalui antarmuka *split-screen* tanpa perlu membuka banyak tab browser.
* **Kualitas Kode Zero-Duplication:** Seluruh utilitas, skema validasi, registri status, dan komponen UI (*DataTable*, *MediaUploader*, *Form Create/Edit*) digunakan ulang lintas modul.

---

## 3. Peran Pengguna (User Roles & Permissions)

| Peran | Akses & Tanggung Jawab Utama |
| :--- | :--- |
| **Pengunjung Publik (Guest)** | Menjelajahi profil sekolah, membaca berita & agenda, melihat prestasi/galeri, mengecek info kuota SPMB, dan menghubungi sekolah via WhatsApp. |
| **Calon Siswa / Orang Tua (`student`)** | Registrasi akun, mengisi formulir SPMB bertahap (simpan draf & kirim), mengunggah dokumen dan mengoreksi butir yang diminta panitia, memantau status verifikasi, dan mengunduh bukti pendaftaran PDF + QR Code. |
| **Admin Konten / Operator (`editor`)** | Mengelola seluruh modul CMS profil sekolah (Beranda & Profil, Guru & Staf, Berita, Agenda, Prestasi, Ekskul, Galeri, Pusat Unduhan, Testimoni, Media Library) tanpa akses keputusan akhir SPMB. |
| **Panitia / Verifikator SPMB (`verifier`)** | Melihat daftar pendaftar, memverifikasi biodata & dokumen per berkas (*Valid* / *Minta Revisi*), mengubah status kelulusan, dan mengekspor data Excel/CSV. |
| **Admin (`admin`)** | Akses penuh ke seluruh modul CMS, SPMB, pengaturan tahun ajaran & gelombang, manajemen pengguna, dan konfigurasi identitas situs. |

---

## 4. Ruang Lingkup Fitur (Functional Requirements)

### A. Portal Profil Sekolah (Publik)

| Modul | Kebutuhan Fungsional |
| :--- | :--- |
| **Beranda (Landing Page)** | Menampilkan 11 *section* terstruktur: Navbar transparan, Hero Slider (dengan status kuota SPMB), Sambutan Kepala Sekolah, Berita Terbaru + Widget Agenda Sekolah, Program Unggulan, Pita Statistik, Prestasi Membanggakan, Ekstrakurikuler, Galeri Media (Tab Foto & Video), Banner CTA SPMB, Testimoni, dan Footer + tombol WhatsApp melayang. |
| **Profil Sekolah (`/profil`)** | Halaman profil kelembagaan memuat Visi & Misi, identitas & akreditasi sekolah, kurikulum terpadu & tahfidz, fasilitas sekolah, serta tautan ke direktori Guru & Staf. |
| **Guru & Staf (`/guru`)** | Direktori pendidik dan tenaga kependidikan (Pimpinan, Guru Kelas, Guru Tahfidz, Staf) lengkap dengan pencarian, filter bidang, foto, nama, dan jabatan. |
| **Berita & Artikel (`/berita`)** | Daftar artikel dan pengumuman dengan pencarian, filter kategori, paginasi, dan halaman detail (`/berita/[slug]`) dengan metadata SEO/OpenGraph serta artikel terkait. |
| **Agenda Sekolah (`/agendas`)** | Daftar kegiatan sekolah dengan lencana tanggal, filter bulan/tahun, pembeda status (*Akan Datang*, *Berlangsung*, *Selesai*), pencarian, dan opsi tambah ke kalender (`.ics` / Google Calendar). |
| **Prestasi & Ekstrakurikuler** | Halaman daftar prestasi (filter tingkat: Sekolah, Kabupaten, Provinsi, Nasional) dan daftar ekstrakurikuler lengkap dengan jadwal serta pembina. |
| **Galeri Foto & Video (`/galeri`)** | Tampilan berbasis *tab* (Album Foto dengan *lightbox preview* + Galeri Video terintegrasi *embed* YouTube). |
| **Pusat Unduhan (`/unduhan`)** | Daftar dokumen resmi publik berformat PDF (Brosur SPMB, Kalender Akademik, Surat Edaran) dengan filter kategori, informasi ukuran file, dan tombol unduh langsung. |
| **Informasi SPMB (`/spmb`)** | Halaman informasi khusus berisi status gelombang aktif, sisa kuota *real-time*, alur 4 langkah pendaftaran, syarat berkas (*accordion*), jadwal penting, dan tombol masuk/daftar. |

### B. Portal Calon Siswa / Orang Tua (SPMB)

1. **Autentikasi & Akun:** Registrasi, *login*, verifikasi email, dan *reset password*.
   * Satu akun dapat mendaftarkan satu anak per tahun ajaran di seluruh gelombang. Lanjutkan draf yang ada atau pindah ke gelombang terbuka dalam tahun yang sama. Setelah pengiriman, penolakan pun tidak membuka pendaftaran kedua.
   * Tahun baru dimulai dengan formulir kosong. Tanpa tahun aktif, pendaftaran ditutup dan riwayat tetap dapat dibaca per tahun serta nomor. Draf dan koreksi lama ikut terkunci. Bukti dan QR tetap tersedia sesuai status.
2. **Multi-Step Registration Wizard:**
   * **Langkah 1 — Biodata Siswa:** Nama lengkap, NISN, NIK, tempat/tanggal lahir, jenis kelamin, agama, alamat lengkap.
   * **Langkah 2 — Data Orang Tua / Wali:** Nama, pekerjaan, penghasilan, dan nomor WhatsApp aktif ayah/ibu/wali.
   * **Langkah 3 — Asal Sekolah & Jalur Seleksi:** Asal sekolah, tahun lulus, pilihan jalur (Reguler, Prestasi, Afirmasi, Zonasi) dan gelombang aktif.
   * **Langkah 4 — Unggah Dokumen:** *Drag-and-drop* berkas wajib (Pas Foto, Kartu Keluarga, Akta Kelahiran, Ijazah/SKL, Sertifikat Prestasi opsional) dengan validasi format (JPG/PNG/PDF) dan batas ukuran.
   * Mendukung **Auto-Save Draft** sehingga pendaftar dapat melanjutkan pengisian kapan saja sebelum klik *Kirim Pendaftaran*.
3. **Dashboard Status Tracker:**
   * Menampilkan *progress stepper* visual: `Draf` → `Menunggu Verifikasi` → `Perlu Revisi` (jika ada) → `Terverifikasi` → `Diterima / Ditolak`.
   * Setelah pengiriman, hanya butir yang diminta panitia dapat diedit di portal. Tampilkan catatan, tautan, kemajuan dan petunjuk menghubungi panitia untuk butir terkunci. Permintaan lama menunggu konfirmasi panitia.
   * **Simpan Koreksi** menyimpan usulan sebagian. Unggahan tersimpan langsung. **Kirim Ulang** menyertakan perubahan terakhir setelah semua nilai berbeda dan valid serta pengganti lengkap. Pengiriman mengembalikan status ke antrean tanpa mengganti nomor, waktu kirim pertama atau kuota. Koreksi dapat diselesaikan setelah jadwal berakhir selama tahun masih aktif.
4. **Bukti Pendaftaran Digital (PDF + QR Code):**
   * Pendaftar dapat mengunduh kartu bukti pendaftaran resmi berformat PDF yang memuat nomor registrasi unik, pas foto, ringkasan biodata, dan QR Code untuk verifikasi panitia.

### C. Admin Dashboard Terpadu (CMS + SPMB)

1. **Bento Overview Dashboard:**
   * 4 KPI utama: Total Pendaftar vs Kuota (dengan *progress bar*), Antrean Menunggu Verifikasi, Konten Dipublikasikan, dan Agenda Terdekat.
   * Grafik tren pendaftaran harian dan panel *Antrean Verifikasi Prioritas*.
2. **Command Palette (`Ctrl+K`):**
   * Pencarian global lintas modul untuk melompat ke menu, membuat konten baru, atau mencari pendaftar berdasarkan Nama/NISN/Nomor Registrasi.
3. **Manajemen CMS Sekolah:**
   * CRUD terpadu untuk Beranda & Profil Sekolah (Hero Slider, Visi-Misi, Fasilitas, Sambutan Kepala Sekolah, Program Unggulan, Statistik Sekolah), Guru & Staf, Berita & Pengumuman (*Rich Text Editor*), Agenda, Prestasi, Ekstrakurikuler, Galeri Foto/Video, Pusat Unduhan (PDF publik), dan Testimoni.
   * **Split Live Preview:** Pratinjau langsung tampilan kartu/section saat admin menyunting konten.
   * **Media Library Terpusat:** Penyimpanan aset publik yang dapat digunakan ulang di berbagai halaman tanpa unggah ganda.
4. **Manajemen SPMB & Verifikasi:**
   * **Tahun Ajaran & Gelombang:** Admin menyiapkan tahun, gelombang, jadwal WIB dan kuota tahun serta gelombang. Aktivasi mengarsipkan tahun sebelumnya secara atomik. Statistik, antrean, pencarian dan ekspor menggunakan tahun aktif atau arsip terpilih. Hasil kosong bila keduanya tidak ada.
   * **Permintaan koreksi** memerlukan catatan umum dan minimal satu kolom biodata atau berkas dengan alasan. Sertakan semua berkas bertanda revisi. Pemeriksaan dan keputusan terkunci sampai kirim ulang atau pembatalan. Panitia dapat membatalkan dengan alasan dan konfirmasi pembuangan usulan, kemudian membuka permintaan baru. Data resmi tetap utuh dan berkas terkait kembali menunggu pemeriksaan.
   * **Split-Screen Document Verifier:** Layar terbagi dua—panel kiri menampilkan biodata, status, dan tombol keputusan per dokumen (`Valid` / `Minta Revisi` + catatan); panel kanan merender pratinjau foto/PDF beresolusi penuh dengan kontrol *zoom* dan rotasi.
   * **Audit Trail:** Mencatat riwayat perubahan status (siapa memverifikasi, kapan, dan catatan perubahan).
   * **Ekspor Data:** Ekspor daftar pendaftar ke format Excel (`.xlsx`) dan CSV sesuai filter aktif (gelombang, jalur, status).
   * **Notifikasi Otomatis:** Kirim satu pemberitahuan setelah permintaan atau pembatalan berhasil, serta email keputusan panitia. Tampilkan kegagalan email tanpa membatalkan transaksi.

---

## 5. Kebutuhan Non-Fungsional (Non-Functional Requirements)

* **Keamanan Dokumen Privat:** Berkas sensitif pendaftar (KK, Akta, NIK) disimpan di *private storage* dan hanya dapat diakses melalui *authenticated endpoint* dengan validasi kepemilikan (*Policy*: hanya pemilik akun atau admin berwenang).
* **Validasi Terpusat:** Seluruh input formulir divalidasi di sisi klien dan server menggunakan satu skema **Zod** bersama.
* **Performa & SEO:** Halaman publik menggunakan *Server-Side Rendering (SSR)* SvelteKit, *lazy loading* gambar dengan *fallback* otomatis (`SmartImage`), serta metadata *OpenGraph* dinamis untuk berita dan profil sekolah.
* **Responsivitas & Aksesibilitas:** Mendukung tampilan *mobile*, *tablet*, dan *desktop* penuh, memenuhi standar kontras warna WCAG AA (rasio $\ge 4.5:1$), serta navigasi *keyboard* penuh pada komponen `shadcn-svelte`.

---

## 6. Roadmap Implementasi (Milestone)

| Fase | Ruang Lingkup Pekerjaan | Output Utama |
| :--- | :--- | :--- |
| **Milestone 1: Fondasi** | Setup SvelteKit, Tailwind v4, `shadcn-svelte`, Design System (`design.md`), Database Schema, dan Sistem Auth + RBAC. | Halaman `/design-system`, Login/Register, dan *middleware* proteksi *role*. |
| **Milestone 2: CMS Publik & Admin** | Membangun seluruh modul konten profil sekolah di Admin Dashboard + Media Library + halaman Beranda, Profil (`/profil`), Guru & Staf (`/guru`), Berita, `/agendas`, Prestasi, Ekskul, Galeri, dan Pusat Unduhan (`/unduhan`). | Website Profil Sekolah aktif dan dapat dikelola penuh lewat CMS. |
| **Milestone 3: Portal SPMB** | Membangun Manajemen Tahun Ajaran/Gelombang, *Multi-Step Registration Wizard*, *Private Document Storage*, dan *Status Tracker* siswa. | Alur pendaftaran siswa berjalan end-to-end. |
| **Milestone 4: Verifikasi & Rilis** | Membangun *Split-Screen Document Verifier*, PDF Bukti Pendaftaran + QR Code, Ekspor Excel/CSV, notifikasi email, dan *Command Palette (`Ctrl+K`)*. | Sistem siap produksi (*Production Ready*). |