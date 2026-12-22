"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmailField, PasswordField } from "../fields";
import { register } from "./actions";
import { validateRegistration } from "./validate";

export default function RegisterForm() {
  const [result, action, pending] = useActionState(register, "");
  const [error, setError] = useState("");

  if (result === "verify" || result === "created") {
    return (
      <p role="status" className="mt-6 text-center text-sm text-slate-700">
        {result === "verify"
          ? "Cek email ITB kamu dan buka tautan verifikasi sebelum masuk."
          : "Akun berhasil dibuat. Silakan masuk."}
      </p>
    );
  }

  return (
    <form
      action={action}
      className="mt-8 text-sm"
      onSubmit={(event) => {
        const { error } = validateRegistration(new FormData(event.currentTarget));
        setError(error ?? "");
        if (error) event.preventDefault();
      }}
    >
      <EmailField label="Email ITB" />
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

