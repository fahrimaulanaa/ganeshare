"use server";

import { revalidatePath } from "next/cache";
import { validUsername, usernameHint } from "@/lib/auth";
import { normalizeAvatar } from "@/lib/avatar";
import { activeStudent } from "@/lib/supabase/access";
import { createClient } from "@/lib/supabase/server";
import { requestReset } from "@/app/(auth)/forgot-password/actions";

async function session() {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  const student = await activeStudent(client, user);
  return student && !student.isAdmin ? { client, user, student } : null;
}

export async function sendMyReset() {
  const current = await session();
  if (!current) return "Silakan masuk kembali.";
  const form = new FormData();
  form.set("email", current.student.email);
  return requestReset("", form);
}

export async function saveIdentity(_: string, form: FormData) {
  const current = await session();
  if (!current) return "Silakan masuk kembali.";
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  if (username && !validUsername(username)) return usernameHint;
  if (!username && current.student.username) return "Username tidak boleh kosong.";
  const changes: { username?: string; avatar?: string | null } = {};
  if (username) changes.username = username;
  const file = form.get("photo");
  if (form.get("remove") === "yes") changes.avatar = null;
  else if (file instanceof File && file.size) {
    try { changes.avatar = await normalizeAvatar(file); }
    catch { return "Pilih foto JPG, PNG, atau WebP maksimal 2 MB dan 20 megapiksel."; }
  }
  if (!Object.keys(changes).length) return "Pilih foto atau isi username.";
  const { data, error } = await current.client.from("student_profiles").update(changes)
    .eq("user_id", current.user.id).select("user_id").maybeSingle();
  if (error?.code === "23505") return "Username sudah digunakan. Pilih username lain.";
  if (error || !data) return "Profil gagal disimpan. Coba lagi.";
  revalidatePath("/", "layout");
  return "saved";
}
