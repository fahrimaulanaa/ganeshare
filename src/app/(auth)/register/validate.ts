import { isStudentEmail, validatePassword, validUsername, usernameHint } from "@/lib/auth";

export function validateRegistration(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!isStudentEmail(email)) {
    return { error: "Gunakan email @mahasiswa.itb.ac.id." };
  }
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  if (!validUsername(username)) return { error: usernameHint };
  return { email, username, ...validatePassword(form) };
}
