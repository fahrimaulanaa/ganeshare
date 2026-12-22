"use client";

import { useActionState } from "react";
import Link from "next/link";
import { EmailField, PasswordField } from "../fields";
import { Button } from "@/components/ui/button";
import { login } from "./actions";

export default function LoginForm() {
  const [error, action, pending] = useActionState(login, "");

  return (
    <>
      <form action={action} className="mt-8 text-sm">
        <EmailField />
        <PasswordField />
        {error && !pending && <p role="alert" className="mt-4 text-red-700">{error}</p>}
        <Button disabled={pending} type="submit" className="mt-7 h-14 w-full cursor-pointer rounded-full bg-slate-900 text-base font-bold hover:bg-slate-800">
          {pending ? "Memproses…" : "Login"}
        </Button>
      </form>
      <div className="mt-5 flex items-center justify-center gap-5 text-sm font-semibold text-blue-600">
        <Link className="py-1 hover:underline" href="/forgot-password">Forgot Password</Link>
        <span aria-hidden className="h-4 w-px bg-slate-200" />
        <Link className="py-1 hover:underline" href="/register">Daftar</Link>
      </div>
    </>
  );
}
