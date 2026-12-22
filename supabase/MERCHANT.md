# Ganeshare Listener

## Aktivasi

1. Uji di staging dengan migrasi 001–007 terpasang. Instal dependensi sesuai AGENTS.md. Jalankan npm run test:auth dengan Node 24, npm run test:qris, npm run lint dan npm run build. Tes REST memakai klien Supabase dengan transport lokal PGlite tanpa kredensial produksi.
2. Pastikan harga grup menyisakan ruang bagi kode unik di bawah batas QRIS Rp 10 juta. Migrasi 202612210008_merchant.sql berlaku segera pada booking baru. Selaraskan rilis UI dan migrasi saat pemesanan dijeda agar pemberitahuan kode tampil sebelum pemesanan. Cadangkan database sebelum penerapan. Jangan menjalankan ulang migrasi terdahulu.
3. Konfigurasikan NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY dan SUPABASE_SERVICE_ROLE_KEY dari proyek yang sama. Kunci terakhir hanya di runtime server. Gunakan HTTPS, batasi permintaan pairing per IP di gateway dan jangan merekam Authorization, kode, body atau respons pairing. Redeploy Next.js dan uji akses admin serta mahasiswa.
4. Build Android release dengan GANESHARE_URL=https://host-anda.example/ di gradle.properties pengguna. Tandatangani APK. Debug memakai mock lokal. Jangan menyalin database debug ke produksi.
5. Admin membuka /dashboard?tab=payments dan memilih Hubungkan perangkat baru. Salin kode 32 karakter ke HP dalam 5 menit. Untuk perangkat yang sama, pilih Kode sambung ulang agar ID dan antrean bertahan. Kode digunakan satu kali. Setelah berhasil, muat ulang panel dan uji koneksi. Cabut akses jika HP hilang.
6. Buat booking uji, cocokkan tagihan dengan QR, lakukan pembayaran yang diotorisasi dan muat ulang panel. Pastikan booking yang cocok berubah menjadi paid dan event berstatus auto_paid. Uji pengiriman ulang, cabut token, tes akses dan cek penolakan. Periksa juga alur bukti manual. Jika perangkat bermasalah, cabut akses dan gunakan bukti manual dengan nominal yang sudah diterbitkan.

## Aturan

Satu merchant per instalasi backend. Booking lama tidak diubah. Booking baru menyimpan base_amount dan amount sebagai total akhir termasuk tambahan Rp 1–999, juga untuk riwayat dan proses manual. PostgreSQL mengalokasikan nominal lintas grup dalam transaksi dan menahan nominal selama booking terbuka serta 24 jam sesudah ditutup. Tidak ada pembatalan otomatis. Jika nominal habis atau melebihi batas, transaksi booking dibatalkan dengan P1006. Nominal bisa dipakai kembali setelah masa tahan. Sinyal sebelum waktu booking tidak berlaku.

Sejak migrasi 009, respons API matched untuk sinyal baru berarti pelunasan otomatis telah dicatat sebagai auto_paid di database. Baris lama dengan status database matched tetap kandidat manual. Periksa mutasi resmi sebelum pelunasan manual. Konfirmasi menyimpan referensi unik untuk jalur listener dan memperbarui status dalam satu transaksi. Jika dilunasi otomatis, bukti pending menjadi superseded dan tetap tersimpan. Untuk kasus lain gunakan antrean bukti. Jalur bukti lama tidak menyimpan referensi terstruktur, sehingga admin harus memeriksa penggunaan ulang antarjalur sendiri. Sinyal ganda, ambigu atau terlambat memerlukan pemeriksaan. Arsip tidak mengubah booking. Status di HP adalah respons saat ingest.

## REST

Semua body JSON maksimum 4096 byte. POST /api/devices/pair menerima code dan name, membalas device_id dan token. Rute lainnya memerlukan Authorization Bearer. GET /api/devices/me dan DELETE /api/devices/me mengembalikan 204. DELETE mencabut token.

POST /api/payments/merchant-events memakai Idempotency-Key sama dengan event_id UUID v4 dan X-Sent-At UTC yang diperbarui tiap retry (toleransi 5 menit). Kirim event_id, device_id, provider gopay_merchant, currency IDR, amount integer positif aman JavaScript, notification_at UTC dan reference_id null. Tanpa isi mentah. Server menolak waktu notifikasi lebih dari 5 menit di masa depan. Respons 200 berisi success, message dan status matched, unmatched, requires_review atau duplicate. Kunci sama dengan payload berbeda menghasilkan 409. 400/422 untuk format tidak valid, 401/403 untuk autentikasi, 429 untuk batas 60 sinyal baru per menit per perangkat, 503 untuk backend tidak tersedia. Retry dengan UUID semula pada gangguan sementara.


## Pelunasan otomatis (009)

Aktif di produksi mulai 21 Desember 2026 pukul 22.00.47 WIB. Untuk instalasi baru, jalankan 009 sesudah 008. Hanya event dari perangkat terdaftar dengan tepat satu booking aktif dan intent terbuka yang dapat melunasi. Waktu notifikasi harus sesudah atau sama dengan waktu aktivasi, pairing dan booking, maksimum 24 jam lalu dan tidak di masa depan. Sinyal terdahulu untuk booking yang sama atau dengan waktu dan nominal identik memerlukan pemeriksaan. Pengiriman ulang dengan ID sama tetap duplicate. Booking tanpa intent atau lebih dari satu kandidat tidak dilunasi. Gunakan antrean bukti manual untuk requires_review dan unmatched.

Autentikasi membuktikan identitas perangkat. Server tidak memeriksa mutasi langsung ke GoPay. Rekonsiliasi berkala tetap diperlukan. Jika perangkat hilang, cabut token. Untuk menghentikan otomatisasi, operator database dapat menjalankan UPDATE ganeshare_private.auto_payment_policy SET enabled=false WHERE singleton; untuk mengaktifkan kembali gunakan SET enabled=true, starts_at=clock_timestamp() dengan kondisi yang sama. Tidak ada pemrosesan ulang otomatis untuk riwayat.
