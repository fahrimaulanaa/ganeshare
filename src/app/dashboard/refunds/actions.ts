"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { activeStudent } from "@/lib/supabase/access";

export async function processRefund(id: string, _: string, form: FormData) {
  const request = await headers();
  const origin = request.get("origin");
  if (!origin || origin === "null" || new URL(origin).host !== request.get("host") ||
      request.get("sec-fetch-site") === "cross-site") return "Akses ditolak.";
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !(await activeStudent(client, data.user))?.isAdmin) return "Akses ditolak.";
  const action = form.get("action");
  if (action !== "processing" && action !== "completed" && action !== "rejected") return "Tindakan tidak valid.";
  const note = form.get("note");
  if (action !== "processing" && (typeof note !== "string" || !note.trim() || note.length > 300))
    return "Isi keterangan hingga 300 karakter.";
  if (action === "completed" && form.get("confirmed") !== "on") return "Konfirmasi transfer terlebih dahulu.";
  const result = await client.rpc("refund_admin", {
    p_action: action, p_id: id, p_note: note, p_page: 0, p_status: null,
  });
  if (result.error || result.data !== true) return "Status gagal diperbarui. Muat ulang dan periksa pengajuan sebelum melanjutkan.";
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  redirect("/dashboard?tab=refunds&status=" + action + "&refund=" + id);
}
