# Aktivasi akun internal dan pendaftaran SPMB

Terapkan migrasi `20261215000001_internal_accounts.sql` dan `20261215000002_published_post_categories.sql` sebelum menjalankan versi aplikasi ini. Akun admin yang sudah ada mempertahankan perannya. Untuk database uji kosong, buat akun email terkonfirmasi melalui Supabase Auth lalu tetapkan peran `admin` pada profilnya lewat SQL Editor sebelum menguji menu Pengguna. Pastikan `SUPABASE_SERVICE_ROLE_KEY` tersedia hanya di server aplikasi.

Di Supabase Authentication, buka **Sign In / Providers → Email** dan nonaktifkan **Confirm email**. Pertahankan pendaftaran dan provider Email dalam keadaan aktif. Formulir SPMB membuat sesi saat pendaftaran berhasil dan langsung membuka portal. Email dipakai sebagai identitas masuk. Kepemilikan alamat email tidak diperiksa saat pendaftaran. [Konfigurasi Supabase Auth](https://supabase.com/docs/guides/auth/general-configuration)

Uji menggunakan akun pendaftar sintetis. Setelah mendaftar, pastikan portal terbuka, lalu keluar dan masuk kembali dengan email serta kata sandi yang sama. Periksa penolakan akses ke panel admin dan respons saat email sudah dipakai. Jika pendaftaran gagal, cocokkan waktu percobaan dan kode kesalahan dengan Supabase Auth Logs. [Panduan diagnosis log Supabase](https://supabase.com/kb/troubleshooting/database-error-saving-new-user-RU_EwB)
