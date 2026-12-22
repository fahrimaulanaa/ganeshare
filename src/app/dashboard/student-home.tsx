import Image from "next/image";
import Link from "next/link";
import { Users } from "lucide-react";
import StudentShell from "@/components/shared/student-shell";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils";
import { services } from "./groups/services";

export default async function StudentHome() {
  const client = await createClient();
  const { data, error } = await client.from("open_groups")
    .select("id,provider,price_idr,available,capacity").order("created_at", { ascending: false });
  return (
    <StudentShell>
      <h1 className="mb-7 text-3xl font-extrabold tracking-[-0.045em] sm:text-4xl">Grup patungan <span className="text-blue-600">terbuka</span></h1>
      {error ? <p role="alert">Grup gagal dimuat. Coba muat ulang halaman.</p> :
        !data.length ? <p className="rounded-3xl bg-white p-8 text-center">Belum ada grup dengan slot tersedia.</p> :
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map(group => {
            const ai = services.find(service => service.name === group.provider);
            return (
              <li key={group.id}>
                <Link href={`/groups/${group.id}`} className="block rounded-[28px] border border-white bg-white p-7 shadow-[0_14px_40px_-22px_#30407155] transition hover:border-blue-300 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-blue-600">
                <div className="flex items-center gap-4">
                  {ai && <Image alt="" src={ai.icon} width={42} height={42} />}
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight">{group.provider}</h2>
                    <p className="text-xs text-slate-500">Grup #{group.id.slice(0,8)}</p>
                  </div>
                </div>
                <p className="my-7 text-sm text-slate-500"><strong className="text-3xl font-extrabold tracking-tight text-slate-900">{formatRupiah(group.price_idr)}</strong> / orang</p>
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                  <Users size={17} /> {group.available} dari {group.capacity} slot tersedia
                </div>
                <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-linear-to-r from-sky-400 to-blue-600" style={{ width: (100 * group.available / group.capacity) + "%" }} />
                </div>
                </Link>
              </li>
            );
          })}
        </ul>}
    </StudentShell>
  );
}
