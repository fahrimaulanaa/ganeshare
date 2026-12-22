"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { activeStudent } from "@/lib/supabase/access";
import { sealBank, openDestination } from "@/lib/group-secrets";


export async function logout() {
  const client = await createClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new Error("Gagal keluar. Coba lagi.");
  redirect("/login");
}


async function refundSession() {
  const request = await headers();
  const origin = request.get("origin");
  if (!origin || new URL(origin).host !== request.get("host") ||
      request.get("sec-fetch-site") === "cross-site") return null;
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  const student = await activeStudent(client, user);
  return student && !student.isAdmin ? { client, user } : null;
}

export async function saveBank(_: string, form: FormData) {
  try {
    const session = await refundSession();
    if (!session) return "Silakan masuk kembali.";
    const { client, user } = session;
    const [bank, holder, number] = ["bank","holder","number"].map(name => {
      const value = form.get(name);
      return typeof value === "string" ? value.trim() : "";
    });
    if (!bank || bank.length > 80 || !holder || holder.length > 120 || !/^[0-9]{5,30}$/.test(number)) {
      return "Periksa nama bank, pemilik dan nomor rekening.";
    }

    const revision = form.get("revision");
    const values = {
      sealed_bank: sealBank(user.id, "profile", bank, holder, number),
      revision: crypto.randomUUID(),
    };
    const table = client.from("refund_destinations");
    const result = await (revision
      ? table.update(values).eq("owner_id", user.id).eq("revision", revision)
      : table.insert({ ...values, owner_id: user.id })).select("revision").maybeSingle();
    if (result.error && result.error.code !== "23505") return "Rekening gagal disimpan.";
    if (!result.data) return "Rekening sudah berubah. Muat ulang halaman sebelum mengedit.";
    revalidatePath("/profile");
    return "saved";
  } catch {
    return "Rekening gagal disimpan. Coba lagi nanti.";
  }
}

export async function requestRefund(booking: string, revision: string) {
  const failed = "Pengajuan gagal. Coba lagi nanti.";
  try {
    const session = await refundSession();
    if (!session || typeof booking !== "string" || typeof revision !== "string") return failed;
    const { client, user } = session;
    const { data: payment } = await client.from("my_payments").select("eligible").eq("id", booking).maybeSingle();
    if (!payment?.eligible) return "Pembayaran ini belum memenuhi syarat.";
    const { data } = await client.from("refund_destinations").select("sealed_bank")
      .eq("owner_id", user.id).eq("revision", revision).maybeSingle();
    if (!data) return "Rekening berubah. Muat ulang dan periksa kembali.";
    const { bank, holder, number } = openDestination(user.id, data.sealed_bank);
    const { error } = await client.from("refund_accounts").insert({
      booking_id: booking, sealed_bank: sealBank(user.id, booking, bank, holder, number),
    });
    if (error && error.code !== "23505") return failed;
    revalidatePath("/profile");
    return "Pengembalian dana sudah diajukan.";
  } catch {
    return failed;
  }
}
