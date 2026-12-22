"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { isStudentEmail } from "@/lib/auth";
import { activeStudent } from "@/lib/supabase/access";
import { createClient } from "@/lib/supabase/server";
import { sealAccount } from "@/lib/group-secrets";
import { services } from "./services";

const denied = "Akses ditolak. Masuk kembali sebagai admin.";
const stale = "Data berubah atau tidak tersedia. Muat ulang halaman.";
const failed = "Perubahan gagal disimpan. Coba lagi nanti.";
const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);

async function adminClient() {
  const request = await headers();
  const origin = request.get("origin");
  if (!origin || new URL(origin).host !== request.get("host") ||
      request.get("sec-fetch-site") === "cross-site") return null;
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !(await activeStudent(client, data.user))?.isAdmin) return null;
  return client;
}

function numberField(value: FormDataEntryValue | null, max: number) {
  if (typeof value !== "string" || !/^[1-9][0-9]{0,9}$/.test(value)) return null;
  return Number(value) <= max ? Number(value) : null;
}

export async function saveGroup(form: FormData, groupId?: string, revision?: string) {
  try {
    const client = await adminClient();
    if (!client) return denied;
    if (groupId !== undefined && (!validId(groupId) || !validId(revision))) return stale;
    const provider = form.get("provider");
    const email = form.get("account");
    const password = form.get("secret");
    const price = numberField(form.get("price"), 2147483647);
    const capacity = numberField(form.get("capacity"), 32767);
    if (typeof provider !== "string" || !services.some(s => s.name === provider)) return "Pilih layanan AI.";
    if (!price || !capacity) return "Gunakan bilangan bulat positif untuk harga dan kapasitas.";
    const id = groupId ?? randomUUID();
    let secrets;
    if (!groupId || email || password) {
      if (typeof email !== "string" || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
        return "Periksa email akun sharing.";
      }
      if (typeof password !== "string" || !password.trim() || Buffer.byteLength(password) > 1024) {
        return "Masukkan password akun sharing.";
      }
      secrets = sealAccount(id, provider, email.trim(), password);
    }
    const values = { provider, price_idr: price, capacity, ...secrets };
    const groups = client.from("sharing_groups");
    const { data, error } = groupId
      ? await groups.update(values).eq("id", id).eq("revision", revision).select("id").maybeSingle()
      : await groups.insert({ id, ...values }).select("id").single();
    if (error?.code === "23505") return "Akun ini sudah digunakan untuk layanan tersebut.";
    if (error?.code === "23514") return "Periksa kapasitas. Perubahan layanan memerlukan grup kosong dan kredensial baru.";
    if (error) return failed;
    if (!data) return stale;
    revalidatePath("/dashboard");
    return "saved";
  } catch {
    return failed;
  }
}

export async function manageGroup(id: string, operation: string, value: string) {
  try {
    const client = await adminClient();
    if (!client) return denied;
    if (!validId(id) || typeof value !== "string") return stale;
    if (operation === "delete" && validId(value)) {
      const { data, error } = await client.from("sharing_groups").delete()
        .eq("id", id).eq("revision", value).eq("occupied", 0).select("id").maybeSingle();
      if (error) return failed;
      if (!data) return "Grup sudah berubah atau masih memiliki anggota aktif.";
    } else if (operation === "book") {
      const email = value.trim().toLowerCase();
      if (email.length > 254 || !isStudentEmail(email)) return "Gunakan email mahasiswa ITB.";
      const { error } = await client.from("group_bookings").insert({ group_id: id, email });
      if (error?.code === "P1001") return "Akun mahasiswa aktif dan terverifikasi tidak ditemukan.";
      if (error?.code === "P1002") return "Slot sudah penuh atau grup tidak tersedia.";
      if (error?.code === "23505") return "Mahasiswa sudah memiliki slot di grup ini.";
      if (error) return failed;
    } else if ((operation === "paid" || operation === "cancelled") && validId(value)) {
      const { data, error } = await client.from("group_bookings").update({ status: operation })
        .eq("id", value).eq("group_id", id).eq("status", "booked").select("id").maybeSingle();
      if (error?.code === "P1005") return "Tinjau bukti terlebih dahulu di menu Pembayaran.";
      if (error) return failed;
      if (!data) return stale;
    } else return stale;
    revalidatePath("/dashboard");
    return "saved";
  } catch {
    return failed;
  }
}
