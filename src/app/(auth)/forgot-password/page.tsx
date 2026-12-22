import Link from "next/link";
import ForgotPasswordForm from "./forgot-password-form";

export const metadata = { title: "Lupa Password | Ganeshare" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="mt-7 text-center text-[28px] font-extrabold tracking-tight sm:text-[32px]">
        Lupa Password?
      </h1>
      <p className="mt-2 text-center text-[15px] text-balance text-slate-500">
        Masukkan email ITB kamu untuk menerima link reset password.
      </p>
      <ForgotPasswordForm />
      <p className="mt-5 text-center text-sm font-semibold text-blue-600">
        <Link href="/login" className="hover:underline">Kembali ke Login</Link>
      </p>
    </>
  );
}
