# Pendaftaran per tahun ajaran dan koreksi SPMB

13 Desember 2026 · Pilihan A untuk pendaftaran tahunan

## Tujuan dan pilihan

Orang tua bisa memperbaiki kesalahan yang ditemukan panitia tanpa mengulang pendaftaran. Revisi berkas saja lebih sederhana, tetapi tidak menyelesaikan kesalahan biodata. Pengguna memilih koreksi biodata dan berkas dengan penandaan oleh panitia. Pilihan ini menambah langkah memilih kolom, sekaligus menjaga bagian yang sudah diperiksa.

## Tahap 1 — Pendaftaran per tahun ajaran

Pengguna meminta data tahun kemarin dibiarkan utuh. Gunakan hubungan pendaftaran → gelombang → tahun ajaran yang sudah ada. Tahun kalender pada nomor pendaftaran dan waktu input tidak menentukan tahun ajaran. Pemisahan berdasarkan relasi ini mempertahankan nomor, berkas, QR dan riwayat lama tanpa menyalin atau memindahkan data. Hindari membuat tabel baru per tahun karena akan memerlukan pemindahan data dan perubahan kueri setiap tahun.

- Admin menyiapkan tahun baru beserta gelombang, jadwal dan kuota. Aktivasi dilakukan dalam satu transaksi. Jika gagal, tahun aktif sebelumnya tetap berlaku. Hanya satu tahun aktif. Tahun yang sudah selesai diarsipkan secara eksplisit, terpisah dari tahun mendatang yang masih dalam persiapan. Jangan aktifkan ulang arsip, pindahkan gelombang berisi pendaftar antar tahun atau hapus tahun yang sudah memiliki pendaftaran. Jangan mengubah data historis saat pemasangan fitur.
- Satu akun hanya dapat mendaftarkan satu anak per tahun ajaran di seluruh gelombang. Lanjutkan draf yang sama. Selama masih draf, gelombang dapat diganti ke gelombang terbuka dalam tahun yang sama. Setelah dikirim, termasuk bila ditolak, jangan buat pendaftaran kedua. Akun yang sama dapat memulai formulir kosong pada tahun berikutnya. Tampilkan pilihan gelombang sesuai waktu Jakarta dan kuota. Baca riwayat berdasarkan tahun dan ID, termasuk bila arsip lama memuat lebih dari satu baris. Jika belum ada tahun aktif, tampilkan informasi pendaftaran ditutup dan akses riwayat.
- Riwayat per tahun hanya-baca bagi pemilik dan panitia berwenang. Pertahankan hak unduh bukti sesuai status serta QR lama. Sediakan label tahun dan gelombang untuk riwayat dan PDF walau tahun nonaktif, tanpa membuka data siswa lain. Kunci mutasi pendaftaran, dokumen dan objek historis di server, database dan Storage, termasuk dari tab yang dibuka sebelum pergantian tahun.
- Dashboard, antrean, pencarian, daftar, ringkasan, statistik, kuota dan ekspor memakai tahun aktif secara bawaan. Panitia dapat memilih tahun tertentu untuk melihat arsip dan mengunduh laporan dengan label tahun. Tanpa tahun aktif atau pilihan eksplisit, hasil kosong. Pastikan filter gelombang berasal dari tahun terpilih. Periksa kapasitas tahun dan gelombang dalam satu transaksi ketika menerima kiriman baru.

## Tahap 2 — Koreksi dalam tahun aktif

Saat pemasangan, perlakukan tahun nonaktif yang sudah memiliki pendaftaran sebagai arsip hanya-baca tanpa menulis ulang baris lama. Tahun nonaktif kosong dapat disiapkan. Saat berganti tahun, arsipkan tahun sebelumnya dalam transaksi aktivasi. Untuk permintaan lama yang masih berada dalam tahun aktif tanpa daftar koreksi, panitia harus mengonfirmasi daftar dan catatan berdasarkan berkas bertanda sebelum siswa dapat mengedit.

1. Admin atau verifikator membuka pendaftaran yang menunggu verifikasi. Di panel keputusan, panitia mencentang kolom biodata, memilih berkas yang perlu diganti, atau keduanya. Wajib ada minimal satu pilihan dan catatan umum. Tiap berkas yang dipilih juga mendapat alasan. Pertahankan pratinjau dan pemeriksaan berkas yang ada. Kirim permintaan dalam satu transaksi. Status menjadi `revision_needed`. Kirim satu pemberitahuan setelah transaksi berhasil tanpa menyertakan data sensitif.
2. Portal menampilkan catatan, daftar koreksi dan tautan ke bagian pertama yang diminta. Contoh jika NIK siswa dan KK dipilih, hanya NIK siswa dan unggahan KK yang terbuka. Biodata lain tampil hanya-baca. Tampilkan kemajuan setiap butir. Siswa boleh keluar dan melanjutkan.
3. Tombol Simpan Koreksi menyimpan perubahan parsial tanpa mengubah status. Unggahan langsung disimpan. Tampilkan kegagalan dan sediakan coba lagi. Setiap nilai terpilih harus berbeda dari nilai awal dan memenuhi validasi pengiriman. Mengembalikan nilai awal membuka kembali butir tersebut. Berkas pengganti berhasil dicatat sebagai menunggu pemeriksaan. Berkas lainnya mempertahankan hasil sebelumnya.
4. Kirim Ulang memvalidasi data lengkap termasuk perubahan terakhir yang belum disimpan. Jika belum lengkap, tunjukkan kekurangannya. Jika lengkap, tutup putaran dan kembalikan ke `pending_verification` tepat sekali. Nomor pendaftaran, waktu pengiriman pertama dan penggunaan kuota tetap. Panitia menilai kembali dan bisa meminta putaran baru. Saat putaran terbuka, blokir keputusan akhir dan perubahan permintaan.

## Jika permintaan keliru

- Semua berkas yang sebelumnya ditandai perlu revisi otomatis masuk ke daftar beserta catatannya. Panitia harus memperbaiki hasil pemeriksaan yang keliru sebelum menerbitkan permintaan. Jangan sisakan berkas bertanda di luar putaran.
- Bila kesalahan ada pada kolom terkunci atau permintaan tidak tepat, orang tua melihat petunjuk menghubungi panitia. Admin atau verifikator dapat membatalkan putaran dengan alasan wajib setelah mengonfirmasi bahwa usulan yang belum dikirim akan dibuang. Kembalikan pendaftaran ke antrean, pertahankan data resmi, kembalikan berkas yang diminta ke status menunggu pemeriksaan, catat pembatalan dan beri tahu orang tua. Bersihkan unggahan usulan yang tidak dirujuk. Panitia dapat menerbitkan permintaan baru. Tolak penyimpanan dari putaran yang dibatalkan.

## Batasan dan konsistensi

- Pilihan kolom berasal dari isian yang terlihat pada langkah biodata siswa, orang tua/wali dan asal sekolah. Kecualikan input tersembunyi, gelombang, jalur, akun dan atribut internal. Bedakan setiap subkolom orang tua. Pakai daftar izin yang sama pada tampilan dan server. Pertahankan validasi Zod. Draf awal tetap mengikuti alur lama.
- Gunakan migrasi Supabase tambahan. Simpan satu putaran aktif per pendaftaran, pilihan, catatan, pelaku, waktu dan progres. Pisahkan usulan perubahan dari data resmi sampai pengiriman ulang. Bandingkan dengan data resmi, tanpa menyalin nilai sensitif ke log. Simpan nomor versi untuk menolak perubahan dari tab lama. Batasi akses pada pemilik dan panitia berwenang melalui kebijakan database dan Storage. Tolak perubahan langsung yang melewati pembatasan.
- Gunakan objek privat berversi. Catat unggahan baru hanya setelah berhasil disimpan. Pertahankan objek lama hingga pengiriman ulang berhasil, lalu bersihkan objek yang tidak dirujuk. Pastikan kegagalan unggah atau metadata tidak menghilangkan dokumen aktif. Gunakan validasi jenis dan batas ukuran berkas yang berlaku.
- Pada pengiriman ulang, gabungkan hanya perubahan yang diminta, pertahankan subkolom lain, perbarui metadata berkas, status dan riwayat secara atomik. Jangan kirim notifikasi berulang saat menyimpan. Jika email gagal, tampilkan hasilnya kepada panitia tanpa membatalkan transaksi.
- Jangan memproses ulang revisi dari tahun sebelumnya, termasuk draf dan permintaan yang belum selesai. Koreksi tahun aktif yang sudah diminta dapat dikirim ulang setelah jadwal gelombang berakhir selama tahun masih aktif, tanpa mengambil kursi baru.
- Di luar tahap ini ada aktivasi gelombang nyata, reset sandi dan perubahan produksi. Pelaksana menentukan nama tabel, pemisahan komponen dan bentuk pengujian. Sinkronkan PRD, arsitektur dan audit saat perilaku baru diterapkan.

## Kriteria penerimaan

Uji dua tahun dengan nama gelombang sama dan akun yang sama. Pastikan tahun baru dimulai kosong, arsip tetap dapat dibaca, laporan terpisah dan percobaan mengedit arsip ditolak. Bandingkan data, riwayat, nomor, QR dan berkas lama sebelum dan sesudah pergantian. Uji tanpa tahun aktif, aktivasi gagal, pergantian saat formulir terbuka dan perebutan kursi terakhir. Gunakan data sintetis.

Uji koreksi biodata saja, berkas saja, kombinasi keduanya, simpan dan lanjutkan, nilai belum berubah, data tidak valid, berkas gagal diganti, dua tab, kirim ganda, putaran berikutnya dan revisi lama. Pastikan siswa lain dan editor tidak dapat mengakses koreksi. Pastikan bagian yang tidak dipilih tetap utuh termasuk data orang tua dalam JSON. Uji regresi draf awal, riwayat, PDF dan QR setelah pengiriman ulang dengan data sintetis.
