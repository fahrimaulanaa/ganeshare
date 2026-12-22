"use server";

import { createHash,randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { activeStudent } from "@/lib/supabase/access";

export async function merchantAction(form: FormData) {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!(await activeStudent(client,user))?.isAdmin) return { error: "Akses ditolak." };
  const op = String(form.get("op"));
  if (!["issue","revoke","confirm","dismiss","list"].includes(op)) return { error: "Tindakan tidak valid." };
  const code = op === "issue" ? randomBytes(16).toString("hex") : undefined;
  const payload = {
    device: form.get("device"), event: form.get("event"), booking: form.get("booking"),
    reference: form.get("reference"), offset: Number(form.get("offset")),
    digest: code && createHash("sha256").update(code).digest("hex")
  };
  const { data,error } = await client.rpc("merchant_admin",{op,payload});
  if (error) return { error: error.code === "23505" ? "Referensi sudah digunakan." :
    "Operasi gagal. Muat ulang dan periksa status booking, bukti serta konfigurasi server." };
  if (op !== "list") {
    revalidatePath("/dashboard");
    if (op === "confirm") revalidatePath("/profile","layout");
  }
  return { code, data };
}
