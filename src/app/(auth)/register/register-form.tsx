"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmailField, PasswordField } from "../fields";
import { register, resendVerification } from "./actions";
import { usernameHint } from "@/lib/auth";
import { validateRegistration } from "./validate";

export default function RegisterForm() {
  const [result, action, pending] = useActionState(register, "");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [notice, resend, sending] = useActionState(resendVerification, "");

  if (result === "verify" || result === "created") {
    return (
      <div className="mt-6 space-y-4 text-center text-sm text-slate-700">
      <p role="status">
        {result === "verify"
          ? "Cek email ITB kamu dan buka tautan verifikasi sebelum masuk."
          : "Akun berhasil dibuat. Silakan masuk."}
      </p>
      {result === "verify" && <form action={resend}>
        <input type="hidden" name="email" value={email} />
        <button disabled={sending} className="cursor-pointer font-bold text-blue-700">{sending ? "Mengirim…" : "Kirim ulang email verifikasi"}</button>
        {notice && <p role="status" className="mt-2">{notice}</p>}
      </form>}
      </div>
    );
  }

  return (
    <form
      action={action}
      className="mt-8 text-sm"
      onSubmit={(event) => {
        const form = new FormData(event.currentTarget);
        setEmail(String(form.get("email") ?? ""));
        const { error } = validateRegistration(form);
        setError(error ?? "");
        if (error) event.preventDefault();
      }}
    >
      <EmailField label="Email ITB" />
      <label className="mt-5 block font-semibold">Username
        <input name="username" required minLength={3} maxLength={24} autoCapitalize="none" autoComplete="nickname"
          placeholder="Contoh: ganesha_24" className="mt-2 block h-14 w-full rounded-full border border-slate-200 bg-slate-50 px-5 font-normal" />
      </label>
      <p className="mt-2 text-xs text-slate-600">{usernameHint} Ketersediaan diperiksa saat pertama masuk.</p>
      <PasswordField autoComplete="new-password" placeholder="Minimal 12 karakter" />
      <PasswordField
        name="confirmPassword"
        label="Konfirmasi Password"
        autoComplete="new-password"
        placeholder="Ulangi password"
      />
      {!pending && (error || result) && <p role="alert" className="mt-4 text-red-700">{error || result}</p>}
      <Button disabled={pending} type="submit" className="mt-7 h-14 w-full cursor-pointer rounded-full bg-slate-900 text-base font-bold hover:bg-slate-800">
        {pending ? "Memproses…" : "Daftar"}
      </Button>
    </form>
  );
}

