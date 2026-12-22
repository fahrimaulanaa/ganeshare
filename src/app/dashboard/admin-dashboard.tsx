import "@fontsource-variable/plus-jakarta-sans";
import GroupList from "./groups/group-list";
import RefundQueue from "./refunds/queue";
import QrisSettings from "./payments/qris-settings";
import MerchantPanel from "./payments/merchant-panel";
import ProofQueue from "./payments/proof-queue";
import { services } from "./groups/services";
import Image from "next/image";
import LivePayments from "@/components/shared/live-payments";
import Link from "next/link";
import {
  ArrowUpRight, BadgeCheck, CalendarDays, CreditCard, Layers3,
  LayoutDashboard, LogOut, ShieldCheck, Sparkle, Users, Undo2,
} from "lucide-react";
import Brand from "@/components/shared/brand";

const modules = [
  { id: "refunds", name: "Pengembalian dana", icon: Undo2, tone: "bg-amber-50 text-amber-700", detail: "Pengajuan dan transfer" },
  { id: "users", name: "Pengguna", icon: Users, tone: "bg-blue-50 text-blue-600", detail: "Akun dan peran pengguna" },
  { id: "groups", name: "Grup Patungan", icon: Layers3, tone: "bg-violet-50 text-violet-600", detail: "Layanan AI dan slot grup" },
  { id: "payments", name: "Pembayaran", icon: CreditCard, tone: "bg-emerald-50 text-emerald-600", detail: "Transaksi dan verifikasi" },
];
const navigation = [{ id: "", name: "Dashboard", icon: LayoutDashboard }, ...modules];
const panel = "rounded-[26px] border border-white/90 bg-white shadow-[0_10px_30px_-16px_#39446630]";
const href = (id: string) => id ? `/dashboard?tab=${id}` : "/dashboard";

function Welcome() {
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-white bg-linear-to-br from-[#daf2ff] via-[#e2eaff] to-[#f1dcff] p-7 sm:p-10">
      <div className="relative z-10 lg:max-w-[55%]">
        <p className="flex items-center gap-2 text-sm font-bold text-blue-700">
          <ShieldCheck size={18} /> Panel Admin
        </p>
        <h2 className="mt-4 text-3xl font-extrabold tracking-[-0.045em] sm:text-4xl">
          Selamat datang, <span className="text-blue-600">Admin!</span>
        </h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-slate-600">
          Kelola pengguna, grup patungan, dan pembayaran Ganeshare dari sini.
        </p>
      </div>
      <div aria-hidden className="absolute top-1/2 right-[3%] hidden h-56 w-80 -translate-y-1/2 items-center justify-center lg:flex lg:scale-85 xl:scale-100">
        {[160, 230, 300].map(size => (
          <div key={size} style={{ width: size, height: size }} className="absolute rounded-full border border-white/90" />
        ))}
        <Sparkle className="absolute top-10 right-14 fill-amber-300 text-amber-300" />
        <Sparkle className="absolute bottom-9 left-28 size-4 fill-blue-400 text-blue-400" />
        {services.map(service => (
          <div key={service.name} className={`absolute grid size-[74px] place-items-center rounded-[22px] bg-white shadow-[0_12px_20px_-6px_#45548642] ${service.position}`}>
            <Image alt="" src={service.icon} width={44} height={44} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Profile({ email }: { email: string }) {
  return (
    <section className={`${panel} p-6 sm:p-7`}>
      <h2 className="text-lg font-bold tracking-tight">Akun saya</h2>
      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-5">
        <div className="grid size-12 place-items-center rounded-full bg-blue-100 text-blue-700"><ShieldCheck /></div>
        <div className="min-w-0 flex-1 basis-52">
          <p className="font-bold">Admin</p>
          <p className="mt-1 text-sm break-all text-slate-500">{email}</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <BadgeCheck size={16} /> Terverifikasi
        </span>
      </div>
    </section>
  );
}

export default function AdminDashboard({ email, tab, group, refunds, logout }: {
  refunds: { status?: string; page?: string; refund?: string };
  email: string;
  tab?: string;
  group?: string;
  logout: () => Promise<void>;
}) {
  const active = modules.find(item => item.id === tab);
  const date = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full", timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <div
      className="min-h-dvh p-3 sm:p-6 lg:p-8"
      style={{
        fontFamily: '"Plus Jakarta Sans Variable", sans-serif',
        background: `radial-gradient(ellipse at 5% 15%, #cdefff, transparent 45%),
          radial-gradient(ellipse at 95% 15%, #e2deff, transparent 40%),
          radial-gradient(ellipse at 95% 90%, #fce1f1, transparent 45%),
          linear-gradient(#f5faff, #f4f5ff 55%, #fff7f0)`,
      }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 min-[700px]:flex-row lg:gap-10">
        <aside className={`${panel} flex flex-wrap items-center justify-between gap-4 p-4 min-[700px]:sticky min-[700px]:top-6 min-[700px]:h-[calc(100dvh-3rem)] min-[700px]:min-h-[460px] min-[700px]:w-52 md:w-60 min-[700px]:shrink-0 min-[700px]:flex-col min-[700px]:flex-nowrap min-[700px]:items-stretch min-[700px]:justify-start min-[700px]:px-3 md:px-5 min-[700px]:py-8 lg:top-8 lg:h-[calc(100dvh-4rem)] lg:w-64`}>
          <Brand />
          <nav aria-label="Menu admin" className="order-last grid w-full grid-cols-2 gap-2 min-[700px]:order-none min-[700px]:mt-8 min-[700px]:grid-cols-1">
            {navigation.map(({ id, icon: Icon, name }) => {
              const selected = (active?.id ?? "") === id;
              return (
                <Link key={id} href={href(id)} aria-current={selected ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-2xl px-2 py-3 text-xs font-semibold transition-colors sm:gap-3 sm:px-4 sm:py-4 sm:text-sm ${selected ? "bg-slate-900 text-white shadow-md" : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"}`}>
                  <Icon size={19} /> {name}
                </Link>
              );
            })}
          </nav>
          <form action={logout} className="min-[700px]:mt-auto min-[700px]:border-t min-[700px]:border-slate-100 min-[700px]:pt-4">
            <button className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2 text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 min-[700px]:p-4">
              <LogOut size={19} /> Keluar
            </button>
          </form>
        </aside>
        <main className="min-w-0 flex-1 space-y-6 pb-6 min-[700px]:pt-3">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight">{active?.name ?? "Dashboard"}</h1>
            <p className="flex items-center gap-2 text-sm font-medium text-slate-600"><CalendarDays size={17} /> {date}</p>
          </header>
          {!active && (
            <>
              <Welcome />
              <section>
                <h2 className="mb-4 text-lg font-bold tracking-tight">Pengelolaan</h2>
                <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
                  {modules.map(({ id, icon: Icon, name, tone, detail }) => (
                    <Link key={id} href={href(id)} className={`${panel} group flex items-center gap-4 p-5 transition-shadow hover:shadow-lg lg:block xl:p-6`}>
                      <div className={`grid size-12 shrink-0 place-items-center rounded-2xl lg:float-left ${tone}`}><Icon /></div>
                      <ArrowUpRight className="order-last ml-auto size-5 text-slate-400 group-hover:text-blue-600 lg:mt-1" />
                      <div className="clear-both lg:pt-5">
                        <h3 className="font-bold">{name}</h3>
                        <p className="mt-1 text-sm text-slate-500">{detail}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </>
          )}
          {(!active || active.id === "users") && <Profile email={email} />}
          {active?.id === "groups" && <><LivePayments /><GroupList id={group} /></>}
          {active?.id === "refunds" && <RefundQueue {...refunds} />}
          {active?.id === "payments" && <><LivePayments /><MerchantPanel /><ProofQueue /><QrisSettings /></>}
        </main>
      </div>
    </div>
  );
}



