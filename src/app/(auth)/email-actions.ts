"use server";

import { validatePassword, verifiedStudent } from "@/lib/auth";
import { isolatedClient } from "@/lib/supabase/isolated";

export async function verifyEmailLink(form: FormData) {
  const type = form.get("type");
  const token = form.get("token");
  const invalid = "Link tidak valid atau sudah kedaluwarsa.";
  if ((type !== "signup" && type !== "recovery") ||
    typeof token !== "string" || !/^[a-zA-Z0-9_-]{32,256}$/.test(token)) return invalid;

  const credentials = type === "recovery" ? validatePassword(form) : null;
  if (credentials?.error) return credentials.error;
  try {
    const { auth } = isolatedClient();
    const { data, error } = await auth.verifyOtp({ type, token_hash: token });
    if (error || !data.session) return invalid;
    let changed = false;
    try {
      if (!verifiedStudent(data.user)) return invalid;
      if (type === "recovery") {
        if (!credentials?.password) return invalid;
        const update = await auth.updateUser({ password: credentials.password });
        if (update.error) return "Password gagal diperbarui. Minta link baru dan gunakan password yang berbeda.";
        changed = true;
      }
    } finally {
      const logout = await auth.signOut({ scope: changed ? "global" : "local" });
      if (logout.error) throw logout.error;
    }
    return "success";
  } catch {
    return "Proses belum bisa dipastikan. Coba masuk atau minta link baru.";
  }
}
