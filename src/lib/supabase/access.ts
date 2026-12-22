import type { SupabaseClient, User } from "@supabase/supabase-js";
import { verifiedStudent } from "@/lib/auth";

export async function activeStudent(client: SupabaseClient, user: User | null) {
  if (!verifiedStudent(user)) return null;
  const { data, error } = await client.from("student_profiles")
    .select("user_id, role, username").eq("user_id", user.id).maybeSingle();
  if (error || data?.user_id !== user.id) return null;
  return { email: user.email, isAdmin: data.role === "admin", username: data.username as string | null };
}
