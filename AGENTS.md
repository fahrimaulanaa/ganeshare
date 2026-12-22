# Ganeshare

## Project Overview
Ganeshare adalah platform patungan langganan AI Pro khusus mahasiswa ITB. Email @mahasiswa.itb.ac.id wajib terverifikasi. NIM dapat digunakan sebagai verifikasi tambahan.

## Tech Stack & Commands
Next.js 15 App Router, React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui dan Supabase SSR.
- `npm ci` memasang dependensi dari lockfile.
- `npm run dev` menjalankan server pengembangan.
- `npm run lint` memeriksa src dengan ESLint tanpa toleransi peringatan.
- `npm run build` membuat build produksi dan memeriksa tipe.
- `npm start` menjalankan hasil build.
- `npm run test:auth` menguji migrasi dan RLS pada PGlite terisolasi dengan mock Auth di tests/auth.sql.

## Directory Map / State
- Migrasi 202612210013_profile_identity.sql diterapkan. student_profiles.username unik dan avatar JPEG privat melalui RLS. Registrasi menyimpan requested_username sebagai preferensi, login terverifikasi pertama mencoba mengklaimnya. src/app/profile/identity-form.tsx dan identity-actions.ts menangani edit profil dan reset lewat email sendiri. src/lib/avatar.ts menormalisasi foto hingga 2 MB menjadi 192×192. StudentShell memakai myIdentity. Uji tests/identity.sql dan node --experimental-strip-types --test tests/identity.mjs.
- /dashboard?tab=refunds di src/app/dashboard/refunds/ memakai RPC refund_admin, migrasi 202612210012_refund_admin.sql sudah diterapkan. openRefund membuka salinan rekening per booking di server saat detail dibuka. Admin mengambil pengajuan lalu mencatat referensi transfer manual atau alasan penolakan. Mahasiswa melihat status di tab Pembayaran. Uji tests/refunds.sql via npm run test:auth.
- src/app/profile/banks.ts menyediakan pencarian bank lokal berdasarkan nama atau kode. BankForm menerima bank lain dan nama pemilik manual tanpa API eksternal. Uji tests/banks.mjs.
- Migrasi 202612210011_refund_destinations.sql diterapkan. /profile?tab=account menyimpan dan mengedit rekening terenkripsi per pemilik di public.refund_destinations kapan saja. /profile?tab=payments memakai requestRefund untuk menyimpan salinan rekening per pengajuan di refund_accounts setelah my_payments.eligible, tanpa pencairan otomatis.
- Migrasi 202612210010_group_counts.sql diterapkan ke Ganeshare. Detail grup memakai paid_count dan occupied melalui RLS untuk daftar anonim, diurutkan dari yang lunas.
- src/components/shared/live-payments.tsx memeriksa perubahan hanya saat tab aktif dan online. GET /profile/payments/[id]/status melalui my_payments dan RLS setiap 4 detik selama booked. MerchantPanel mengambil ulang halaman transaksi aktif setiap 5 detik. Riwayat, grup dan antrean admin memakai router.refresh setiap 10 detik.
- next.config.mjs memisahkan hasil npm run dev (.next-dev) dari npm run build dan npm start (.next). Jangan baca kedua direktori hasil kompilasi.
- Integrasi Listener lokal, migrasi 202612210008_merchant.sql sudah diterapkan ke Supabase Ganeshare melalui MCP (merchant), jangan jalankan ulang. Lihat supabase/MERCHANT.md. ganeshare_private menyimpan payment_intents, merchant_devices, device_pairing_codes dan merchant_payment_events. Trigger menetapkan group_bookings.base_amount dan amount termasuk kode unik. src/app/api/devices/{pair,me} dan src/app/api/payments/merchant-events memakai merchant_device lewat src/lib/merchant-api.ts. Dashboard payments/merchant-panel.tsx dan merchant-actions.ts memakai merchant_admin. Migrasi 202612210009_auto_payment.sql telah diterapkan di produksi. merchant_device melunasi satu tagihan valid secara atomik, menyimpan auto_paid dan menandai bukti pending sebagai superseded. auto_payment_policy mengatur waktu aktivasi. Transaksi ambigu atau tanpa kandidat tetap manual. Bukti manual tetap tersedia. npm run test:auth juga menguji tests/merchant.sql dan tests/merchant-api.mjs (Node 24).
- src/app/profile/payments/[id]/qris-panel.tsx membuat PNG untuk booking sendiri berstatus booked. src/lib/qris.ts memakai my_payments.amount. Nama merchant tetap di QR, tidak ditulis di UI mahasiswa. npm run test:qris menguji konversi dan PNG. Pelunasan otomatis mengikuti aturan migrasi 009, dengan verifikasi manual sebagai cadangan.
- src/app/dashboard/payments/ mengelola QRIS di /dashboard?tab=payments. Migrasi 202612210006_qris.sql diterapkan manual. public.qris_settings memakai RLS, izin baca singleton untuk PostgREST, dan revisi. src/lib/qris-settings.ts memakai QRIS_STATIC_PAYLOAD hanya sebelum penyimpanan pertama. Data terenkripsi via group-secrets.ts dengan GROUP_ENCRYPTION_KEY dan subkunci qris. Jangan commit payload. Uji tests/qris-settings.sql.
- /groups/[id] di src/app/groups/[id]/ berisi detail, tombol Gabung dan Server Action joinGroup. src/lib/supabase/student.ts memvalidasi sesi mahasiswa. /profile/payments/[id] menampilkan booking sendiri dari my_payments dan dapat dibuka ulang dari profil.
- Migrasi 202612210005_join_group.sql sudah diterapkan manual ke Ganeshare. RPC public.join_group mengunci grup, memeriksa harga dan layanan serta mengembalikan booking aktif jika ada. Trigger record_booking mengambil identitas mahasiswa dari sesi. Uji di tests/join.sql.
- Dashboard mahasiswa di src/app/dashboard/student-home.tsx memakai public.open_groups untuk grup dengan occupied < capacity. Navbar bersama di src/components/shared/student-shell.tsx. /profile (src/app/profile/page.tsx) menampilkan grup sendiri, ?tab=account, dan ?tab=payments. actions.ts juga menangani logout bersama dan simpan rekening, bank-form.tsx untuk input.
- Migrasi 202612210004_student_profile.sql diterapkan manual di Ganeshare. RLS mahasiswa membaca booking sendiri serta grup terbuka atau yang pernah dipesan. public.my_payments menentukan kelayakan saat paid_at + 168 jam jika fully_paid_at kosong atau melewati tenggat. public.refund_accounts menyimpan satu rekening terenkripsi per booking via sealBank dengan subkunci refund. Belum ada pencairan otomatis. Uji tests/student.sql via npm run test:auth.
- `src/app/` berisi layout.tsx, globals.css dan page.tsx untuk landing page /. login-link.tsx menganimasikan logo AI bertanda data-flight sebelum menuju /login.
- `src/app/(auth)/` memakai layout.tsx dan fields.tsx bersama untuk kartu autentikasi dan input.
- `src/app/(auth)/login/` melayani /login. login-form.tsx menautkan /register dan /forgot-password. actions.ts memverifikasi login Supabase lalu mengarahkan ke /dashboard.
- `src/app/(auth)/forgot-password/` melayani /forgot-password. actions.ts memvalidasi email ITB dan meminta link pemulihan Supabase untuk /reset-password.
- `src/app/(auth)/register/` melayani /register. register-form.tsx dan actions.ts memakai validate.ts untuk domain ITB dan kecocokan password. Aktifkan konfirmasi email dan pembatasan domain di Supabase sebelum produksi.
- src/app/(auth)/confirm dan reset-password memakai email-form.tsx dan email-actions.ts untuk verifikasi token sekali pakai via POST. Reset mencabut sesi global.
- src/app/dashboard/page.tsx memeriksa peran di server dan menangani logout. admin-dashboard.tsx melayani /dashboard dan ?tab=users|groups|payments untuk admin. Hanya profil sendiri yang tersedia. src/components/shared/brand.tsx dipakai bersama halaman auth.
- src/app/dashboard/groups/ berisi group-form.tsx (buat/edit), services.ts, actions.ts (validasi admin dan mutasi), group-list.tsx serta group-detail.tsx dan group-panel.tsx untuk /dashboard?tab=groups&group=<uuid>. Admin mencatat booking dan pelunasan manual. Booking mandiri tersedia. Belum ada pembayaran otomatis atau akses akun.
- supabase/migrations/202612210003_group_management.sql diterapkan manual via SQL Editor. public.group_bookings menyimpan email mahasiswa, nominal saat booking, status booked/paid/cancelled dan audit waktu. Trigger record_booking mengalokasikan slot atomik, pembatalan melepas slot. Hapus hanya saat occupied=0 dan menghapus riwayat pembatalan. Periksa revision saat edit/hapus. Tes di tests/bookings.sql.
- src/lib/group-secrets.ts memakai GROUP_ENCRYPTION_KEY khusus server dari .env.local. Simpan salinan di pengelola rahasia sebelum menyimpan akun asli. Jangan mengganti kunci tanpa migrasi data. Lihat supabase/README.md.
- supabase/migrations/202612210002_admin_groups.sql diterapkan manual ke ganeshare via SQL Editor. public.sharing_groups memakai RLS dan izin per kolom. ganeshare_private.is_admin() mengecek sesi dan peran aktual. tests/groups.sql dijalankan oleh npm run test:auth.
- src/lib/auth.ts memvalidasi akun ITB dan password baru minimal 12 karakter. src/lib/supabase/access.ts memeriksa profil lewat RLS. isolated.ts membuat klien sementara tanpa cookie untuk registrasi, reset dan verifikasi.
- supabase/migrations/202612210001_itb_auth.sql sudah diterapkan manual via SQL Editor ke proyek ganeshare. Jangan jalankan ulang. public.student_profiles.role default student, admin ditetapkan lewat database saja. RLS membatasi pembacaan ke profil sendiri dengan sesi aktif. Login, refresh halaman dan logout admin telah diuji. Template email dan alur pemulihan belum diuji di remote. Lihat supabase/README.md.
- `src/components/ui/button.tsx` adalah Button shadcn/ui. Konfigurasi ada di components.json. Gunakan `src/components/shared/` untuk Navbar, Footer dan komponen lintas halaman.
- `src/lib/utils.ts` menyediakan cn dan formatRupiah. `src/lib/types/` untuk tipe bersama.
- `src/middleware.ts` mencocokkan /dashboard, /groups, /profile dan turunannya. Pengunjung tanpa akses atau konfigurasi diarahkan ke /login.
- `src/lib/supabase/` berisi config.ts untuk env publik, client.ts untuk akses publik tanpa sesi HttpOnly, server.ts untuk cookie server, middleware.ts untuk refresh sesi dan verifikasi pengguna.
- Salin .env.example ke .env.local untuk Supabase. NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY dipakai oleh klien SSR dan browser. SUPABASE_SERVICE_ROLE_KEY khusus server untuk src/lib/merchant-api.ts. Jangan commit rahasia. Landing page berjalan tanpa env.
- package.json dan package-lock.json menyimpan dependensi serta override PostCSS untuk Next.js. tsconfig.json mengarahkan @/* ke src/*.

## Domain Rules
- Batasi registrasi ke @mahasiswa.itb.ac.id dan akses privat ke email domain itu yang sudah diverifikasi. Terapkan validasi saat registrasi di sisi Supabase dan cek otorisasi pada setiap operasi server serta RLS.
- Untuk Claude Pro, ChatGPT Plus dan Google AI Pro, cek kapasitas dan alokasikan slot secara atomik dalam satu transaksi database agar permintaan bersamaan tidak menyebabkan overbooking.
- Jangan ekspos kredensial atau invite link akun ke client. Proses hanya melalui Server Actions atau API Routes setelah server memverifikasi pembayaran dan hak akses pengguna.

## Agent Working Rules (WAJIB)
1. Selalu baca AGENTS.md terlebih dahulu sebelum mengerjakan tugas baru.
2. Dilarang melakukan full-directory scan, membaca node_modules, .next atau file yang tidak relevan.
3. Gunakan Directory Map untuk membatasi pembacaan dan perubahan hanya pada file terkait tugas.
4. Perbarui Directory Map / State secara ringkas setiap menambah route, tabel database, env variable atau modul penting.
5. Gunakan TypeScript strict dan Server Components secara default. Tambahkan 'use client' hanya bila benar-benar perlu interaktivitas.

- Migrasi 202612210007_payment_proofs.sql sudah diterapkan. /profile/payments/[id]/proof menerima JPG, PNG, WebP hingga 5 MB melalui POST pemilik booking. src/lib/proof-image.ts menormalisasi gambar sebelum enkripsi dengan subkunci proof dari GROUP_ENCRYPTION_KEY. GET pratinjau khusus admin. src/app/dashboard/payments/review.ts memproses keputusan per revisi di menu Pembayaran. Cocokkan mutasi sebelum menyetujui. Trigger persetujuan melunasi booking. Penolakan memerlukan alasan dan membuka unggah ulang. Uji dengan npm run test:auth dan node --experimental-strip-types --test tests/proof-image.mjs.




