"use server";

import { isolatedClient } from "@/lib/supabase/isolated";
import { validateRegistration } from "./validate";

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
