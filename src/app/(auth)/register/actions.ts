"use server";

import { isolatedClient } from "@/lib/supabase/isolated";
import { validateRegistration } from "./validate";
import { isStudentEmail } from "@/lib/auth";

export async function resendVerification(_: string, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!isStudentEmail(email)) return "Gunakan email mahasiswa ITB.";
  try {
    const { error } = await isolatedClient().auth.resend({ type: "signup", email });
    if (error?.status === 429) return "Tunggu sebentar sebelum meminta email baru.";
    if (error && error.status && error.status >= 500) return "Layanan email belum tersedia. Coba lagi nanti.";
    return "Jika akun belum terverifikasi, cek kotak masuk dan folder spam.";
  } catch {
    return "Email belum dapat dikirim. Coba lagi nanti.";
  }
}

export async function register(_: string, form: FormData) {
  const result = validateRegistration(form);
  if (result.error !== undefined) return result.error;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return "Pendaftaran belum tersedia. Konfigurasi Supabase belum lengkap.";
  }
  try {
    const client = isolatedClient();
    const { data, error } = await client.auth.signUp({
      email: result.email,
      password: result.password,
      options: { data: { requested_username: result.username } },
    });
    if (error?.code === "user_already_exists") return "verify";
    if (error?.code === "weak_password") return "Gunakan password yang lebih kuat.";
    if (error) return "Pendaftaran gagal. Periksa data kamu atau coba lagi nanti.";
    if (data.session) {
      await client.auth.signOut({ scope: "local" });
      return "created";
    }
    return "verify";
  } catch {
    return "Layanan pendaftaran tidak dapat dihubungi. Coba lagi nanti.";
  }
}
