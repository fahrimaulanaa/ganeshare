import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
try {
  const [setup, checks] = readFileSync("tests/auth.sql", "utf8").split("-- MIGRATION");
  await db.exec(setup);
  await db.exec(readFileSync("supabase/migrations/202612210001_itb_auth.sql", "utf8"));
  await db.exec(checks);
  await db.exec(readFileSync("supabase/migrations/202612210002_admin_groups.sql", "utf8"));
  await db.exec(readFileSync("tests/groups.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202612210003_group_management.sql", "utf8"));
  await db.exec(readFileSync("tests/bookings.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202612210004_student_profile.sql", "utf8"));
  await db.exec(readFileSync("tests/student.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202612210005_join_group.sql", "utf8"));
  await db.exec(readFileSync("tests/join.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202612210006_qris.sql", "utf8"));
  await db.exec(readFileSync("tests/qris-settings.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/202612210007_payment_proofs.sql", "utf8"));
  await db.exec("select set_config('test.booking',(select id::text from public.group_bookings where status='booked'),false)");
  await db.exec(readFileSync("tests/proofs.sql", "utf8"));
  await db.exec("create role service_role");
  await db.exec(readFileSync("tests/legacy-payments.sql","utf8"));
  await db.exec(readFileSync("supabase/migrations/202612210008_merchant.sql","utf8"));
  await db.exec(readFileSync("tests/merchant.sql","utf8"));
  await (await import("./merchant-api.mjs")).testMerchant(db);
  await db.exec(readFileSync("supabase/migrations/202612210009_auto_payment.sql","utf8"));
  await db.exec(readFileSync("tests/auto-payment.sql","utf8"));
  console.log("OK: pelunasan otomatis, bukti, duplikasi dan review.");
  console.log("OK: nominal unik, pairing, deduplikasi, review, pencabutan.");
  console.log("OK: akses bukti, penolakan, unggah ulang dan verifikasi pembayaran.");
  console.log("OK: izin pengaturan QRIS dan konflik perubahan.");
  console.log("OK: booking mandiri, harga berubah, klik ulang dan slot terakhir.");
  console.log("OK: grup terbuka, privasi mahasiswa, tenggat 168 jam dan rekening.");
  console.log("OK: edit, hapus, booking, pembatalan, pelunasan dan RLS.");
  console.log("OK: grup admin, kolom privat, pencabutan peran, kapasitas.");
  console.log("OK: domain, perubahan email, hak akses, verifikasi, RLS dan pencabutan sesi.");
} finally {
  await db.close();
}




