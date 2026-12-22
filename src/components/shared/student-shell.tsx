import "@fontsource-variable/plus-jakarta-sans";
import Link from "next/link";
import { UserRound } from "lucide-react";
import Brand from "./brand";

export default function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh px-4 py-5 sm:px-8 sm:py-8" style={{
      fontFamily: '"Plus Jakarta Sans Variable", sans-serif',
      background: `radial-gradient(ellipse at 4% 10%, #cff0ff, transparent 44%),
        radial-gradient(ellipse at 96% 20%, #e2ddff, transparent 44%),
        radial-gradient(ellipse at 88% 95%, #fce1f2, transparent 48%),
        linear-gradient(#f5faff,#f1f5ff 48%,#fff7ef)`,
    }}>
      <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white bg-white/90 py-3 pr-4 pl-6 shadow-[0_8px_36px_-20px_#283d77aa]">
        <Link href="/dashboard"><Brand /></Link>
        <Link href="/profile" aria-label="Profil saya" className="grid size-11 place-items-center rounded-full bg-slate-900 text-white transition-colors hover:bg-blue-700">
          <UserRound size={21} />
        </Link>
      </nav>
      <main className="mx-auto max-w-6xl py-10 sm:py-14">{children}</main>
    </div>
  );
}
