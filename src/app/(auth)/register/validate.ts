import { isStudentEmail, validatePassword } from "@/lib/auth";

export function validateRegistration(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!isStudentEmail(email)) {
    return { error: "Gunakan email @mahasiswa.itb.ac.id." };
  }
  return { email, ...validatePassword(form) };
}
