import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getConfig } from "./config";

// Registrasi dan pemulihan tidak boleh mengganti sesi browser.
export function isolatedClient() {
  const { url, key } = getConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
