"use server";

import { isStudentEmail, validUsername } from "@/lib/auth";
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

  let destination = "/dashboard";
  try {
    const client = await createClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) return "Login gagal. Periksa email dan password kamu.";
    const student = await activeStudent(client, data.user);
    if (student?.email.toLowerCase() !== email) {
      await client.auth.signOut({ scope: "local" });
      return "Akses belum tersedia. Pastikan email ITB sudah terverifikasi.";
    }
    const requested = data.user.user_metadata?.requested_username;
    if (!student.isAdmin && !student.username && validUsername(requested)) {
      const { error: claimError } = await client.from("student_profiles")
        .update({ username: requested }).eq("user_id", data.user.id).is("username", null);
      if (claimError) destination = "/profile?tab=account&username=choose";
    }
  } catch {
    return "Layanan login tidak dapat dihubungi. Coba lagi nanti.";
  }
  redirect(destination);
}
