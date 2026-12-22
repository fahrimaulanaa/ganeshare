import "server-only";
import { createClient } from "@/lib/supabase/server";
import { openQris } from "@/lib/group-secrets";

export async function getQrisSettings() {
  const client = await createClient();
  const { data, error } = await client.from("qris_settings")
    .select("revision,sealed_payload,updated_at").single();
  if (error || !data) return null;
  try {
    const payload = data.sealed_payload === null
      ? process.env.QRIS_STATIC_PAYLOAD ?? ""
      : openQris(data.sealed_payload);
    return { payload, revision: data.revision as string, updated: data.updated_at as string | null };
  } catch {
    // Never silently switch payment recipients on a decryption failure.
    return null;
  }
}
