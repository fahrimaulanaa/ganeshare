"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { activeStudent } from "@/lib/supabase/access";

export async function reviewProof(id: string, revision: string, decision: string, reason: string) {
  const denied = "Akses ditolak.";
  const request = await headers();
  const origin = request.get("origin");
  if (!origin || origin === "null" || new URL(origin).host !== request.get("host") ||
    request.get("sec-fetch-site") === "cross-site") return denied;
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !(await activeStudent(client, data.user))?.isAdmin) return denied;
  if (decision !== "approved" && decision !== "rejected") return denied;
  if (decision === "rejected" && (typeof reason !== "string" || !reason.trim() || reason.length > 300)) {
    return "Masukkan alasan penolakan hingga 300 karakter.";
  }
  const result = await client.from("payment_proofs")
    .update({ status: decision, reason: decision === "rejected" ? reason.trim() : null })
    .eq("booking_id", id).eq("revision", revision).eq("status","pending")
    .select("booking_id").maybeSingle();
  if (result.error || !result.data) return "Bukti tidak dapat diproses. Muat ulang dan periksa status terbaru.";
  revalidatePath("/dashboard");
  revalidatePath("/profile", "layout");
  revalidatePath("/groups/[id]", "page");
  return "saved";
}
