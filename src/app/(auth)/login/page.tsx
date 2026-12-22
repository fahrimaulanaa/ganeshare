import LoginForm from "./login-form";

export const metadata = { title: "Masuk | Ganeshare" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mt-7 text-center text-[32px] font-extrabold tracking-tight">Masuk</h1>
      <p className="mt-1 text-center text-[15px] text-slate-500">Gunakan email mahasiswa ITB kamu.</p>
      <LoginForm />
    </>
  );
}
