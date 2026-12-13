# Koreksi biodata dan berkas SPMB

13 Desember 2026 · Rancangan untuk persetujuan

## Tujuan dan pilihan

Orang tua bisa memperbaiki kesalahan yang ditemukan panitia tanpa mengulang pendaftaran. Revisi berkas saja lebih sederhana, tetapi tidak menyelesaikan kesalahan biodata. Pengguna memilih koreksi biodata dan berkas dengan penandaan oleh panitia. Pilihan ini menambah langkah memilih kolom, sekaligus menjaga bagian yang sudah diperiksa.

## Alur satu putaran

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
- Untuk revisi lama tanpa daftar kolom, gunakan berkas yang sudah ditandai beserta catatan yang tersedia. Bila tidak ada berkas bertanda, minta panitia melengkapi permintaan. Jangan membuka seluruh biodata secara otomatis.
- Di luar tahap ini ada pembukaan gelombang, kebijakan kuota baru, reset sandi dan perubahan produksi. Pelaksana menentukan nama tabel, pemisahan komponen dan bentuk pengujian. Sinkronkan PRD, arsitektur dan audit saat perilaku baru diterapkan.

## Kriteria penerimaan

Uji koreksi biodata saja, berkas saja, kombinasi keduanya, simpan dan lanjutkan, nilai belum berubah, data tidak valid, berkas gagal diganti, dua tab, kirim ganda, putaran berikutnya dan revisi lama. Pastikan siswa lain dan editor tidak dapat mengakses koreksi. Pastikan bagian yang tidak dipilih tetap utuh termasuk data orang tua dalam JSON. Uji regresi draf awal, riwayat, PDF dan QR setelah pengiriman ulang dengan data sintetis.
