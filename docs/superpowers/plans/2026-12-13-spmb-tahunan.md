# Pendaftaran tahunan dan koreksi SPMB — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Satu akun mendaftarkan satu anak per tahun ajaran, dengan riwayat utuh dan koreksi terbatas pada butir permintaan panitia.

**Architecture:** Tahun pendaftaran ditentukan oleh gelombang. PostgreSQL menjaga konsistensi transaksi, SvelteKit memeriksa sesi dan input, dan portal memakai tahun aktif untuk tindakan baru. Koreksi bergantung pada aturan tahun aktif.

**Tech Stack:** SvelteKit, Svelte 5, TypeScript, Zod, Supabase PostgreSQL dan Storage, Node test runner.

**Spec:** [Rancangan dan kriteria penerimaan](../specs/2026-12-13-koreksi-spmb-design.md)

## Global Constraints

- Gunakan migrasi tambahan dan data sintetis di lingkungan terisolasi. Jangan menulis ke Supabase produksi atau menyalin, menggabungkan, menghapus atau mengubah arsip.
- Satu tahun aktif. Jadwal Asia/Jakarta. Draf dapat pindah gelombang dalam tahun yang sama. Kirim ulang revisi mempertahankan tanggal kirim pertama, nomor dan kuota.
- Jalankan tes integrasi dengan TEST_SUPABASE_URL dan akun uji terpisah. Hentikan tes jika URL sama dengan PUBLIC_SUPABASE_URL atau konfigurasi uji kosong. Catat tes yang belum dapat dijalankan.

## Review Focus

1. Dua gelombang dibuka pada dua tab, hanya satu draf tercipta.
2. Tahun berganti saat orang tua mengunggah, arsip tetap utuh.
3. Dua tahun memiliki nama gelombang sama, laporan tetap terpisah.
4. Koreksi nomor ayah tidak menimpa data ibu.
5. Unggahan baru berhasil tetapi metadata gagal, berkas asli tetap dapat diakses.

### Task 1: Tahun aktif dan satu pendaftaran

**Files:** `supabase/migrations/20261213000001_spmb_year.sql`, `src/lib/types/database.types.ts`, `src/routes/(admin)/admin/spmb/tahun-ajaran/+page.server.ts` dan `+page.svelte`, `tests/year.test.mjs`.

- [x] Tulis tes `assert.equal(successfulDrafts(account, year), 1)` untuk dua permintaan serentak di dua gelombang. Uji tahun berikutnya, penolakan lalu daftar lagi, pindah gelombang draf, aktivasi gagal, arsip duplikat dan dua pemohon untuk satu kursi.
- [x] Jalankan `node --test tests/year.test.mjs` dan pastikan aturan lintas gelombang gagal sebelum migrasi.
- [x] Buat RPC `save_spmb_year(payload jsonb) returns uuid` untuk aktivasi atomik dan pengarsipan. Lindungi pergantian tahun dan gelombang berisi pendaftar. Kontrol mutasi langsung lewat kebijakan dan trigger, termasuk dokumen dan Storage.
- [x] Serialisasi pembuatan draf per akun dan tahun dengan kunci transaksi, periksa relasi yang sudah ada di seluruh gelombang. Saat submit kunci tahun lalu gelombang, cek waktu dan kuota keduanya. Jangan menambahkan batas unik yang memerlukan perubahan arsip.
- [x] Sambungkan formulir tahun ke RPC, tampilkan status Persiapan, Aktif dan Arsip. Ulangi tes sampai lulus. Simpan perubahan tugas secara terpisah dari pekerjaan pengguna.

### Task 2: Portal dan bukti pendaftaran

**Files:** `src/lib/server/services/spmb.service.ts`, `src/routes/(spmb)/portal/{+page,daftar/+page}.{server.ts,svelte}`, `src/routes/(public)/spmb/+page.server.ts`, `src/routes/api/spmb/{proof/[id],documents}/+server.ts`, `tests/portal.test.mjs`.

- [x] Tulis `assert.equal(newYear.registration, null)`, `assert.deepEqual(afterArchive, beforeArchive)`. Uji juga tanpa tahun aktif, tab kedaluwarsa, unggah saat pergantian tahun, unduh PDF dan QR lama serta akses akun lain.
- [x] Jalankan `node --test tests/portal.test.mjs` dan pastikan pemilihan baris terbaru lintas tahun gagal.
- [x] Ubah `getStudentRegistrationBundle(client,userId,yearId: string | null): Promise<StudentRegistrationBundle>` untuk memfilter tahun sebelum memilih data. Tambah riwayat per ID milik sendiri. Tampilkan Lanjutkan Draf atau status saat sudah ada baris dan formulir kosong hanya untuk tahun aktif yang belum diikuti. Bedakan kegagalan kueri dari hasil kosong.
- [x] Batasi aksi ke tahun aktif, tampilkan label tahun asli pada PDF dan arsip, uji ulang sampai lulus dan simpan perubahan tugas.

### Task 3: Dashboard dan laporan

**Files:** `src/routes/(admin)/admin/{+page,spmb/pendaftar/+page,spmb/pendaftar/[id]/+page}.{server.ts,svelte}`, `src/routes/(admin)/admin/+layout.svelte`, `src/routes/api/{admin/search,spmb/export}/+server.ts`, `src/lib/server/services/{export,spmb}.service.ts`, `tests/reports.test.mjs`.

- [x] Uji `assert.deepEqual(exportedIds, selectedYearIds)` dengan dua Gelombang 1, lebih dari 200 baris, pencarian, filter silang tahun dan tanpa tahun aktif. Jalankan `node --test tests/reports.test.mjs` dan pastikan data tahun lain terdeteksi sebelum perubahan.
- [x] Buat `resolveYearScope(client, yearId: string | null): Promise<{year: AcademicYear | null, waveIds: string[]}>`. Gunakan parameter year pada semua kueri dan tautan. Jangan mengartikan daftar ID kosong sebagai semua tahun. Hitung ringkasan sebelum paginasi. Sertakan tahun di Excel dan CSV.
- [x] Kunci aksi arsip pada detail dan server. Jalankan tes laporan sampai lulus dan simpan perubahan tugas.

### Task 4: Putaran koreksi dan penyimpanan privat

**Files:** `supabase/migrations/20261213000003_spmb_corrections.sql`, `src/lib/types/database.types.ts`, `src/lib/schemas/spmb.schema.ts`, `src/lib/server/services/{private-storage,spmb,mail}.service.ts`, `src/routes/api/spmb/documents/+server.ts`, `tests/corrections.test.mjs`.

- [x] Uji `assert.deepEqual(after.parent_data.mother, before.parent_data.mother)` saat mengubah telepon ayah serta `assert.equal(activePath, oldPath)` saat metadata gagal. Cakup pembatalan, versi lama, akun lain, editor, putaran ganda dan koreksi setelah gelombang tutup. Jalankan `node --test tests/corrections.test.mjs` untuk memastikan tes gagal sebelum implementasi.
- [x] Buat satu putaran terbuka per pendaftaran. RPC `apply_spmb_correction(reg_id uuid, action text, expected_version int, payload jsonb) returns int` memproses open, save, submit, cancel. Verifikasi pelaku, tahun aktif, versi, daftar izin dan transisi. Gabungkan hanya subkolom yang disetujui saat submit dan catat riwayat atomik.
- [x] Simpan usulan dan objek privat berversi secara terpisah. Bersihkan objek tak terpakai setelah transaksi, pertahankan berkas aktif bila gagal. Kirim satu pemberitahuan per pembukaan atau pembatalan setelah berhasil. Ulangi tes sampai lulus dan simpan perubahan tugas.

### Task 5: Panel panitia, portal koreksi dan dokumentasi

**Files:** halaman detail admin dan portal pada tugas 2–3, `src/lib/components/modules/spmb/PrivateDocUploader.svelte`, `docs/{prd,arsitektur,audit-kesiapan}.md`, `tests/workflow.test.mjs`.

- [x] Uji `assert.deepEqual(editableKeys, ['nik','kk'])` untuk kombinasi NIK dan KK. Cakup biodata saja, berkas saja, nilai belum berubah, simpan lalu lanjut, permintaan lama, pembatalan, kirim ganda, putaran baru dan regresi draf. Jalankan `node --test tests/workflow.test.mjs` dan amati kegagalan.
- [x] Tampilkan pilihan kolom, alasan, berkas bertanda wajib dan kontrol pembatalan pada panitia. Tampilkan catatan, kemajuan, Simpan Koreksi, Kirim Ulang dan penanganan kegagalan di portal. Sambungkan ke RPC tugas 4. Blokir keputusan akhir saat masih ada permintaan.
- [x] Jalankan `node --test tests/*.test.mjs`, `npm run check` dan `npm run build`. Target semua lulus. Uji lokal kedua peran dengan akun sintetis dan bandingkan arsip sebelum dan sesudah.
- [x] Perbarui PRD, arsitektur dan audit sesuai hasil nyata, simpan perubahan tugas dan tinjau diff akhir.

## Verifikasi rilis

39 tes lokal lulus. Build Node, pemeriksaan Svelte, dua sesi PostgreSQL dan uji Chrome lokal lulus. Perubahan disimpan di area kerja lokal tanpa menggabungkan kode pengguna ke dalam commit.

- [ ] Ulangi uji kedua peran dan perbandingan arsip pada Supabase staging terpisah, termasuk email dan Storage asli, sebelum rilis produksi.
