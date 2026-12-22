"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { studentClient } from "@/lib/supabase/student";

export async function joinGroup(id: string, price: number, provider: string) {
  const request = await headers();
  const origin = request.get("origin");
  if (!origin || new URL(origin).host !== request.get("host") ||
      request.get("sec-fetch-site") === "cross-site") return "Permintaan tidak valid.";
  const client = await studentClient();
  const { data, error } = await client.rpc("join_group", {
    g: id, expected_price: price, expected_provider: provider,
  });
  if (error?.code === "P1006") return "Nominal QRIS tidak tersedia. Hubungi admin.";
  if (error?.code === "P1002") return "Slot sudah habis atau grup tidak tersedia.";
  if (error?.code === "P1003") return "Harga atau layanan berubah. Muat ulang untuk memeriksa detail terbaru.";
  if (error || !data) return "Booking belum dapat dikonfirmasi. Periksa pembayaran di profil sebelum mencoba lagi.";
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  revalidatePath(`/groups/${id}`);
  redirect(`/profile/payments/${data}`);
}

