"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { EmailField } from "../fields";
import { requestReset } from "./actions";

export default function ForgotPasswordForm() {
  const [result, action, pending] = useActionState(requestReset, "");

  return (
    <form action={action} className="mt-8 text-sm">
      <EmailField label="Email ITB" />
      {!pending && result && (result === "sent" ? (
        <p role="status" className="mt-4 text-slate-700">
          Jika email kamu terdaftar, link reset akan dikirim ke alamat tersebut.
          Cek juga folder spam.
        </p>
      ) : (
        <p role="alert" className="mt-4 text-red-700">{result}</p>
      ))}
      <Button
        disabled={pending}
        type="submit"
        className="mt-7 h-14 w-full cursor-pointer rounded-full bg-slate-900 text-sm font-bold hover:bg-slate-800 sm:text-base"
      >
        {pending ? "Mengirim…" : "Kirim Link Reset Password"}
      </Button>
    </form>
  );
}
