# Audit kesiapan website SDIT Insan Mulia Banyumas

13 Desember 2026 · Pemeriksaan kode lokal, build Node di Windows dan akses publik Supabase dari konfigurasi lokal.

**Rekomendasi sementara — tunda pembukaan SPMB untuk data siswa asli.** Halaman profil bisa ditinjau sekarang. Isi dan periksa konten sebelum diumumkan ke publik. Konfigurasi deployment dan database produksi belum dikonfirmasi.

## Hasil yang terukur

- `npm run check` selesai dengan 0 error dan 0 warning. `npm run build` berhasil menggunakan adapter Node. Build Vercel belum diuji.
- Uji HTTP lokal tanpa login menghasilkan 200 untuk beranda, profil, guru, berita, agenda, prestasi, ekstrakurikuler, galeri, unduhan, SPMB, login, registrasi dan lupa sandi. Akses ke admin, portal dan formulir dialihkan ke login (303). Ekspor tanpa sesi ditolak (401). Uji ini hanya memeriksa respons halaman. Akses jaringan dari sandbox gagal sehingga halaman dapat berisi data cadangan.
- Pemeriksaan Supabase terpisah dengan izin publik dan hanya menghitung baris berhasil. Terlihat 1 pengaturan situs, 1 slide, 0 tahun ajaran aktif dan 0 gelombang aktif. Berita, guru/staf, agenda, program, prestasi, ekskul, galeri, testimoni dan unduhan masing-masing 0 baris publik. Konten draf atau nonaktif bisa saja ada. Tabel kartu QR merespons, tetapi belum ada kartu yang dapat diuji.
- Belum menguji akun nyata, email, unggah, PDF/QR atau ekspor pada layanan tujuan. Aksesibilitas dan tampilan lintas perangkat masih perlu diuji.

## Prioritas sebelum membuka pendaftaran

| Urutan | Temuan dan dampak | Kriteria selesai |
| --- | --- | --- |
| 1 | Di .env lokal, PUBLIC_APP_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY dan MAIL_FROM masih sama dengan .env.example. Layanan email melewati pengiriman dengan kunci contoh. | Atur domain dan URL callback Supabase per lingkungan, gunakan pengirim terverifikasi dan simpan kunci privat hanya di server. Uji email konfirmasi, pemulihan dan perubahan status secara terpisah. |
| 2 | Migrasi kedua menetapkan admin otomatis berdasarkan satu alamat email tetap. | Konfirmasi pemilik admin sekolah, tinjau peran akun yang sudah ada dan ganti mekanisme pemberian admin awal dengan penetapan sekali oleh pengelola berwenang. Gunakan migrasi lanjutan untuk instalasi yang sudah berjalan. |
| 3 | Pengiriman awal memeriksa tahun, jadwal dan kapasitas tahun serta gelombang secara atomik di database lokal. | Ulangi perebutan kursi terakhir di Supabase uji dan cek perubahan tahun dari dua tab saat unggahan berlangsung. |
| 4 | [Lupa sandi](../src/routes/(auth)/forgot-password/+page.server.ts) mengarahkan pengguna ke portal. Belum ditemukan formulir atau aksi penyimpanan sandi baru. | Tautan pemulihan membuka form sandi baru. Uji login dengan sandi baru dan penanganan tautan kedaluwarsa. |
| 5 | Kolom dan berkas koreksi dibatasi per putaran. Permintaan lama tanpa daftar perlu dikonfirmasi panitia. | Uji dua akun, hak akses, penyimpanan sebagian, pembatalan, versi kedaluwarsa dan pengiriman ulang setelah gelombang ditutup. |
| 6 | Unggahan berversi melindungi berkas asli saat metadata gagal. Objek tanpa referensi dapat tertinggal bila pembersihan terputus. | Uji gangguan jaringan, akses privat, batas 5 MB dan pemeriksaan objek tersisa pada Storage uji. |
| 7 | Keputusan terkunci selama koreksi terbuka. Pemeriksaan kelengkapan semua dokumen sebelum keputusan akhir di luar putaran masih perlu ditinjau. | Konfirmasi aturan keputusan dengan panitia dan uji kegagalan email. |
| 8 | Tahun ajaran dan gelombang aktif belum terlihat publik. | Siapkan data uji dahulu di lingkungan pengujian. Setelah alur lulus, atur periode dan kuota resmi melalui /admin/spmb/tahun-ajaran. |

## Verifikasi lokal pendaftaran tahunan dan koreksi

Tiga migrasi tambahan sesudah dua migrasi awal mencakup aturan tahun, ketersediaan dan koreksi. Lihat [urutan dan perilaku migrasi](arsitektur.md#pendaftaran-tahunan-dan-koreksi). Belum ada penerapan ke database produksi dalam pekerjaan ini.

`npm test` menjalankan [tes lokal](../tests/) dengan data sintetis, PostgreSQL tertanam dan simulasi layanan eksternal. Cakupan meliputi tab bersamaan, pindah gelombang, kuota, pergantian tahun, perlindungan arsip, laporan terpisah, bukti dan QR. Tes koreksi memeriksa kombinasi NIK dan KK, subkolom keluarga, simpan dan lanjut, kegagalan metadata, permintaan lama, pembatalan, pengiriman ganda dan versi lama. Pemeriksaan lokal tidak menguji pengiriman email atau Storage Supabase sebenarnya.

Pengujian terpisah dengan dua koneksi PostgreSQL lokal memastikan hanya satu draf lintas gelombang dan satu kiriman untuk kursi terakhir yang berhasil. Uji Chrome dengan akun simulasi memeriksa kemajuan koreksi NIK, penguncian kolom lain, dan perbedaan panel admin aktif dan arsip. Uji ini memakai data sintetis.

## Kesesuaian folder docs

| Dokumen | Hasil perbandingan |
| --- | --- |
| [PRD](prd.md) | Cocok sebagai target fitur. Wizard empat langkah, CMS, ekspor dan kartu QR sudah memiliki implementasi. Simpan draf dipicu tombol atau perpindahan tertentu, belum otomatis saat mengetik. Pembaruan status dan kuota secara langsung belum terlihat. Ijazah/SKL opsional di [skema](../src/lib/schemas/spmb.schema.ts), sedangkan PRD memasukkannya dalam daftar wajib. Konfirmasi ketentuan sekolah. |
| [Arsitektur](arsitektur.md) | Bagian 6 menjelaskan migrasi tambahan, pemicu status, RPC koreksi dan pemanggilan email setelah transaksi. |
| [Desain](design.md) | Warna utama dan aksen sesuai. Panduan font dan ikon sudah disamakan dengan Poppins lokal dan @lucide/svelte. Kesesuaian visual dengan refrensi.png belum dinilai. |
| [Salinan SQL](supabase_migration_cms_spmb.sql) | SHA-256 identik dengan migrasi pertama saja. Gunakan [direktori migrasi](../supabase/migrations/) sebagai acuan berurutan. Migrasi kedua memuat pengaturan admin awal, penghapusan dokumen draf dan kartu QR. Periksa riwayat migrasi sebelum menerapkan perubahan pada database yang sudah ada. |

## Uji penerimaan sebelum rilis

Gunakan proyek Supabase uji terisolasi dan akun uji khusus. Hentikan uji integrasi jika konfigurasi kosong atau `TEST_SUPABASE_URL` sama dengan `PUBLIC_SUPABASE_URL`.

- [ ] Gunakan dua tahun dan gelombang bernama sama. Bandingkan data, riwayat, nomor, QR dan berkas arsip sebelum dan sesudah aktivasi. Periksa filter laporan dan akses tanpa tahun aktif.

- [ ] Editor menerbitkan berita, foto, agenda dan PDF. Pengunjung bisa membuka detail, kalender, unduhan dan WhatsApp sekolah. Periksa data kontak, logo, tanggal serta tampilan saat konten kosong.
- [ ] Gunakan dua akun siswa uji dengan data sintetis. Daftar, konfirmasi email, simpan, keluar, lanjutkan, unggah, kirim dan cek penguncian. Pastikan setiap siswa hanya dapat membaca dokumennya sendiri.
- [ ] Verifikator meminta revisi satu berkas, siswa mengunggah ulang, verifikator menyetujui lalu menetapkan hasil. Cocokkan riwayat, email, kuota, PDF, QR dan ekspor terfilter. Uji juga penolakan dan batas akses editor.
- [ ] Ulangi pada deployment target di ponsel dan desktop. Periksa navigasi keyboard, pencadangan dan pemulihan database serta berkas privat. Catat hasil dan penanggung jawab sebelum membuka gelombang resmi.
