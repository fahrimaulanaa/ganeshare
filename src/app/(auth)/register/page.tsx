import Link from "next/link";
import RegisterForm from "./register-form";

export const metadata = { title: "Daftar | Ganeshare" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mt-7 text-center text-[32px] font-extrabold tracking-tight">Daftar</h1>
      <p className="mt-1 text-center text-[15px] text-slate-500">Gunakan email mahasiswa ITB kamu.</p>
      <RegisterForm />
      <p className="mt-5 text-center text-sm text-slate-600">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-blue-600 hover:underline">Masuk</Link>
      </p>
    </>
  );
}
