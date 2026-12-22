"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { activeStudent } from "@/lib/supabase/access";
import { sealBank } from "@/lib/group-secrets";

export async function logout() {
  const client = await createClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new Error("Gagal keluar. Coba lagi.");
  redirect("/login");
}

export async function submitBank(booking: string, form: FormData) {
  const denied = "Rekening belum bisa ditambahkan untuk pembayaran ini.";
  const failed = "Rekening gagal disimpan. Coba lagi nanti.";
  try {
    const request = await headers();
    const origin = request.get("origin");
    if (!origin || new URL(origin).host !== request.get("host") ||
        request.get("sec-fetch-site") === "cross-site") return denied;
    if (typeof booking !== "string" || !/^[a-f0-9-]{36}$/i.test(booking)) return denied;
    const client = await createClient();
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user || !(await activeStudent(client, user))) return denied;
    const { data } = await client.from("my_payments").select("eligible").eq("id", booking).maybeSingle();
    if (!data?.eligible) return denied;
    const [bank, holder, number] = ["bank","holder","number"].map(name => {
      const value = form.get(name);
      return typeof value === "string" ? value.trim() : "";
    });
    if (!bank || bank.length > 80 || !holder || holder.length > 120 || !/^[0-9]{5,30}$/.test(number)) {
      return "Periksa nama bank, pemilik dan nomor rekening.";
    }
    const { error: saveError } = await client.from("refund_accounts").insert({
      booking_id: booking, sealed_bank: sealBank(user.id, booking, bank, holder, number),
    });
    if (saveError && saveError.code !== "23505") return failed;
    revalidatePath("/profile");
    return "saved";
  } catch {
    return failed;
  }
}
