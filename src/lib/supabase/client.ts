import { createBrowserClient } from "@supabase/ssr";
import { getConfig } from "./config";

export function createClient() {
  const { url, key } = getConfig();
  return createBrowserClient(url, key);
}
