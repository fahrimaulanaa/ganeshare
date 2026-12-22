import Link from "next/link";
import GroupDetail from "./group-detail";
import Image from "next/image";
import { Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils";
import GroupForm from "./group-form";
import { services } from "./services";

export default async function GroupList({ id }: { id?: string }) {
  if (id) return <GroupDetail id={id} />;
  const client = await createClient();
  const { data, error } = await client.from("sharing_groups")
    .select("id,provider,price_idr,capacity,occupied,created_at")
    .order("created_at", { ascending: false });

  return (
    <section className="rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-16px_#39446630] sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold">Daftar grup</h2>
        <GroupForm />
      </div>
      {error ? <p role="alert" className="mt-6">Daftar grup gagal dimuat.</p> : !data.length ? (
        <div className="py-14 text-center">
          <div className="mb-6 flex items-center justify-center -space-x-2">
            {services.map(({ name, icon }) => (
              <div key={name} className="grid size-16 place-items-center rounded-2xl border border-slate-100 bg-white shadow-md first:-rotate-12 last:rotate-12 even:z-10 even:-translate-y-3">
                <Image alt={name} src={icon} width={34} height={34} />
              </div>
            ))}
          </div>
          <h3 className="text-xl font-bold">Belum ada grup patungan</h3>
          <p className="mt-2 text-sm text-slate-600">Buat grup pertama untuk menentukan harga dan jumlah slot.</p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-slate-100">
          {data.map(group => {
            const ai = services.find(s => s.name === group.provider);
            return (
              <li key={group.id} className="flex flex-wrap items-center gap-5 py-5">
                {ai && <Image alt="" src={ai.icon} width={38} height={38} />}
                <div className="mr-auto">
                  <h3 className="font-bold">{group.provider}</h3>
                  <p className="text-xs text-slate-500">Grup #{group.id.slice(0, 8)}</p>
                </div>
                <p className="text-sm"><strong>{formatRupiah(group.price_idr)}</strong> / orang</p>
                <p className="flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                  <Users size={16} /> {group.capacity - group.occupied} dari {group.capacity} slot tersisa
                </p>
                <Link href={`/dashboard?tab=groups&group=${group.id}`} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-bold hover:bg-blue-100">Detail</Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
