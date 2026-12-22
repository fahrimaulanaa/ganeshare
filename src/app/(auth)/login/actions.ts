"use server";

import { isStudentEmail } from "@/lib/auth";
import { activeStudent } from "@/lib/supabase/access";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function login(_: string, form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = form.get("password");
  if (!isStudentEmail(email)) {
    return "Gunakan email @mahasiswa.itb.ac.id.";
  }
  if (typeof password !== "string" || !password) return "Masukkan password.";
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return "Login belum tersedia. Konfigurasi Supabase belum lengkap.";
  }

  try {
    const client = await createClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) return "Login gagal. Periksa email dan password kamu.";
    const student = await activeStudent(client, data.user);
    if (student?.email.toLowerCase() !== email) {
      await client.auth.signOut({ scope: "local" });
      return "Akses belum tersedia. Pastikan email ITB sudah terverifikasi.";
    }
  } catch {
    return "Layanan login tidak dapat dihubungi. Coba lagi nanti.";
  }
  redirect("/dashboard");
}
