"use server";

import { isStudentEmail } from "@/lib/auth";

import { isolatedClient } from "@/lib/supabase/isolated";

export async function requestReset(_: string, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!isStudentEmail(email)) {
    return "Gunakan email @mahasiswa.itb.ac.id.";
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return "Pengiriman link belum tersedia. Konfigurasi Supabase belum lengkap.";
  }

  try {
    const client = isolatedClient();
    const { error } = await client.auth.resetPasswordForEmail(email);
    if (error?.status === 429) return "Terlalu banyak permintaan. Coba lagi nanti.";
    if (error && error.code !== "user_not_found") {
      return "Link belum bisa dikirim. Coba lagi nanti.";
    }
    return "sent";
  } catch {
    return "Layanan pemulihan password tidak dapat dihubungi. Coba lagi nanti.";
  }
}
