# Aktivasi Supabase Auth Ganeshare

Proyek ganeshare sudah menjalankan migrasi 202612210001 sampai 202612210007 secara manual. Jangan jalankan ulang. Untuk proyek kosong, terapkan seluruh migrasi berurutan. Status migrasi CLI perlu diselaraskan sebelum memakai db push.

Untuk QRIS gunakan payload statis asli pada menu Pembayaran admin. Sertakan qris_settings dan payment_proofs saat rotasi GROUP_ENCRYPTION_KEY. Setelah penyimpanan pertama, QRIS_STATIC_PAYLOAD tidak lagi digunakan.

Rekening pengembalian dana menggunakan format v1 dengan subkunci refund dari GROUP_ENCRYPTION_KEY dan konteks [userId, bookingId]. Sertakan data rekening saat rotasi kunci. Jangan log data rekening atau form pembayaran.

## Kunci grup patungan

Gunakan GROUP_ENCRYPTION_KEY berupa 32 byte acak dalam 64 digit heksadesimal. Kunci pengembangan ada di .env.local. Jangan masukkan ke Git, log, variabel publik atau tabel Supabase. Cadangkan di pengelola rahasia. Semua server yang mengakses database yang sama harus menggunakan kunci yang sama. Gunakan proyek terpisah untuk staging.

Format v1 menyimpan IV 12 byte, tag autentikasi 16 byte dan ciphertext AES-256-GCM dalam Base64 setelah awalan v1:. Data terikat pada ID grup dan layanan. Penanda duplikat memakai HMAC dengan subkunci terpisah. Rotasi memerlukan enkripsi ulang dan perhitungan ulang penanda sebelum kunci lama dihapus. Kehilangan kunci menyebabkan akun tidak bisa dipulihkan.

Jangan rekam body permintaan di proxy atau APM. Wajib gunakan HTTPS di luar localhost. Aktifkan MFA admin dan siapkan pemulihan akun sebelum penggunaan produksi. Form tidak menyediakan akses baca kredensial. Penambahan anggota kelak harus mengunci kapasitas dan mencatat keanggotaan dalam transaksi yang sama.

Gunakan proyek khusus Ganeshare. Uji lebih dulu pada staging. Trigger pada auth.users berlaku untuk semua pembuatan akun, termasuk undangan admin. Akun lama di luar ITB tidak dihapus dan tidak mendapat akses profil. Audit akun lama dan status verifikasinya sebelum membuka akses.

1. Di SQL Editor, jalankan sekali [migrasi](migrations/202612210001_itb_auth.sql) sebagai pemilik database. Jangan jalankan tests/auth.sql di Supabase. Jangan ekspos schema ganeshare_private ke Data API.
2. Aktifkan Email/Password dan **Confirm email**. Nonaktifkan anonymous sign-ins, telepon dan provider lain yang tidak dipakai. Tetapkan minimum 12 karakter juga di Supabase. Aktifkan pemeriksaan password bocor bila tersedia. Gunakan [pengaturan password](https://supabase.com/docs/guides/auth/password-security).
3. Tetapkan Site URL ke origin HTTPS aplikasi tanpa garis miring akhir. Untuk proyek development gunakan http://localhost:3000. Batasi redirect ke origin tepercaya. Gunakan SMTP sendiri untuk email mahasiswa dan matikan pelacakan klik yang menulis ulang tautan.
4. Ganti dua [template email](https://supabase.com/docs/guides/auth/auth-email-templates) dengan isi di bawah. Jangan sertakan tautan bawaan lain. Fragmen dibaca browser dan dihapus dari URL. Token dipakai saat submit, bukan saat pemindai email membuka halaman. Jika halaman dimuat ulang sebelum submit, buka kembali email.
5. Salin .env.example ke .env.local dan isi NEXT_PUBLIC_SUPABASE_URL serta NEXT_PUBLIC_SUPABASE_ANON_KEY dengan URL dan publishable key atau anon key. Biarkan SUPABASE_SERVICE_ROLE_KEY kosong. Mulai ulang dev server atau build ulang dengan env deployment yang benar.
6. Atur [rate limits Supabase](https://supabase.com/docs/guides/auth/rate-limits) dan pembatasan POST di reverse proxy per IP tepercaya untuk login, registrasi, verifikasi dan reset. Server Actions berbagi IP keluar. Hindari logging request body, token dan cookie. Jangan cache respons privat atau Set-Cookie di CDN.

## Confirm signup

```html
<a href="{{ .SiteURL }}/confirm#token_hash={{ .TokenHash }}">Verifikasi email ITB</a>
```

## Reset password

```html
<a href="{{ .SiteURL }}/reset-password#token_hash={{ .TokenHash }}">Atur password baru</a>
```

## Verifikasi sebelum rilis

- Jalankan npm run test:auth untuk simulasi PostgreSQL terisolasi. Skema auth dan klaim JWT di tes adalah tiruan.
- Di staging, uji registrasi ITB, penolakan login sebelum konfirmasi, konfirmasi sekali pakai, login dan logout. Pastikan alamat non-ITB ditolak langsung oleh Auth.
- Coba reset dari browser lain, cek password lama ditolak, sesi lama kehilangan akses dashboard, dan link kedua kali ditolak. Pastikan refresh sesi tetap bekerja setelah access token kedaluwarsa.
- Server memvalidasi getUser dan membaca profil melalui RLS yang memeriksa [sesi aktif](https://supabase.com/docs/guides/auth/sessions). Cookie sesi HttpOnly hanya untuk server. Gunakan pemeriksaan yang sama di Server Actions privat. Untuk tabel baru, terapkan RLS dengan ganeshare_private.active_student() dan pemeriksaan kepemilikan atau keanggotaan sendiri. Pencabutan sesi tidak otomatis membatalkan JWT pada layanan yang hanya memeriksa tanda tangan.

- Migrasi 202612210007_payment_proofs.sql sudah diterapkan. /profile/payments/[id]/proof menerima JPG, PNG, WebP hingga 5 MB melalui POST pemilik booking. src/lib/proof-image.ts menormalisasi gambar sebelum enkripsi dengan subkunci proof dari GROUP_ENCRYPTION_KEY. GET pratinjau khusus admin. src/app/dashboard/payments/review.ts memproses keputusan per revisi di menu Pembayaran. Cocokkan mutasi sebelum menyetujui. Trigger persetujuan melunasi booking. Penolakan memerlukan alasan dan membuka unggah ulang. Uji dengan npm run test:auth dan node --experimental-strip-types --test tests/proof-image.mjs.
