import type { User } from "@supabase/supabase-js";

export function validUsername(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9_]{3,24}$/.test(value);
}

export const usernameHint = "Gunakan 3–24 karakter berupa huruf kecil, angka, atau garis bawah.";

export function isStudentEmail(email: string) {
  return /^[^@\s]+@mahasiswa\.itb\.ac\.id$/i.test(email);
}

export function verifiedStudent(user: User | null): user is User & { email: string } {
  return !!user?.email_confirmed_at && !user.is_anonymous &&
    !!user.email && isStudentEmail(user.email);
}

export function validatePassword(form: FormData) {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12) {
    return { error: "Gunakan minimal 12 karakter untuk password." };
  }
  if (password !== form.get("confirmPassword")) {
    return { error: "Konfirmasi password tidak cocok." };
  }
  return { password };
}
