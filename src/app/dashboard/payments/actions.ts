"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { activeStudent } from "@/lib/supabase/access";
import { createClient } from "@/lib/supabase/server";
import { sealQris } from "@/lib/group-secrets";
import { paymentQr } from "@/lib/qris";

export async function saveQris(revision: string, source: string) {
  const denied = "Hanya admin aktif yang boleh mengubah QRIS.";
  const invalid = "Payload tidak valid. Salin QRIS statis asli secara lengkap tanpa mengedit isinya.";
  const request = await headers();
  const origin = request.get("origin");
  if (!origin || new URL(origin).host !== request.get("host") ||
      request.get("sec-fetch-site") === "cross-site") return denied;
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !(await activeStudent(client, data.user))?.isAdmin) return denied;
  if (typeof source !== "string" || source.length > 1500) return invalid;
  const payload = source.trim();
  try {
    await paymentQr(payload, 10000000);
  } catch {
    return invalid;
  }
  const result = await client.from("qris_settings")
    .update({ sealed_payload: sealQris(payload) })
    .eq("revision", revision).select("revision").maybeSingle();
  if (result.error) return "QRIS gagal disimpan. Kode " + result.error.code;
  if (!result.data) return "Pengaturan sudah berubah. Muat ulang halaman ini.";
  revalidatePath("/dashboard");
  revalidatePath("/profile/payments/[id]", "page");
  return "saved";
}
