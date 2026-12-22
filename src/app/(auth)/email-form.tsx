"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordField } from "./fields";
import { verifyEmailLink } from "./email-actions";

export default function EmailForm({ type }: { type: "signup" | "recovery" }) {
  const recovery = type === "recovery";
  const [token, setToken] = useState<string | null>(null);
  const [result, action, pending] = useActionState(async (_: string, form: FormData) => {
    form.set("token", token ?? "");
    form.set("type", type);
    return verifyEmailLink(form);
  }, "");

  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.has("token_hash")) {
      setToken(hash.get("token_hash") ?? "");
      history.replaceState(history.state, "", location.pathname);
    } else {
      setToken((previous) => previous ?? "");
    }
  }, []);

  const success = result === "success";
  return (
    <div className="mt-7 text-sm">
      <h1 className="text-center text-3xl font-extrabold">{recovery ? "Reset Password" : "Verifikasi Email"}</h1>
      {success ? (
        <p role="status" className="mt-5 text-center">
          {recovery ? "Password berhasil diperbarui." : "Email berhasil diverifikasi."} Silakan masuk.
        </p>
      ) : token ? (
        <form action={action}>
          {recovery ? (
            <>
              <PasswordField autoComplete="new-password" label="Password Baru" placeholder="Minimal 12 karakter" />
              <PasswordField autoComplete="new-password" name="confirmPassword" label="Konfirmasi Password" placeholder="Ulangi password baru" />
            </>
          ) : <p className="mt-4 text-center">Konfirmasi email mahasiswa ITB untuk mengaktifkan akunmu.</p>}
          {result && !pending && <p role="alert" className="mt-4 text-red-700">{result}</p>}
          <Button disabled={pending} className="mt-6 h-14 w-full rounded-full bg-slate-900">
            {pending ? "Memproses…" : recovery ? "Simpan Password" : "Verifikasi Email"}
          </Button>
        </form>
      ) : (
        <p className="mt-4 text-center">{token === null ? "Memuat…" : "Buka kembali link dari email ITB kamu."}</p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-4 font-semibold text-blue-600">
        {recovery && !success && <Link href="/forgot-password">Minta link baru</Link>}
        <Link href="/login">Kembali ke Login</Link>
      </div>
    </div>
  );
}
