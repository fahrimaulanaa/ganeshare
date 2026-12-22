import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getConfig } from "./config";

export async function createClient() {
  const store = await cookies();
  const { url, key } = getConfig();
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: url.startsWith("https://") },
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values) {
            store.set(name, value, options);
          }
        } catch {
          // Server Components hanya dapat membaca cookie. Middleware menangani refresh.
        }
      },
    },
  });
}
