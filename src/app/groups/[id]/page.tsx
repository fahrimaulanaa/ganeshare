import Image from "next/image";
import LivePayments from "@/components/shared/live-payments";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import StudentShell from "@/components/shared/student-shell";
import { studentClient } from "@/lib/supabase/student";
import { formatRupiah } from "@/lib/utils";
import { services } from "@/app/dashboard/groups/services";
import JoinButton from "./join-button";

export const metadata = { title: "Detail Grup | Ganeshare" };

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await studentClient();
  const [group, booking] = await Promise.all([
    client.from("sharing_groups").select("id,provider,price_idr,capacity,occupied").eq("id", id).maybeSingle(),
    client.from("my_payments").select("id,status,amount").eq("group_id", id).neq("status", "cancelled").maybeSingle(),
  ]);
  const info = group.data;
  const existing = booking.data;
  const service = services.find(item => item.name === info?.provider);
  return (
    <StudentShell>
      {existing?.status === "booked" && <LivePayments />}
      <section className="mx-auto max-w-lg space-y-6 rounded-[30px] bg-white p-6 shadow-xl shadow-slate-900/10 sm:p-10">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-blue-700"><ArrowLeft size={16} /> Semua grup</Link>
        {group.error || booking.error ? <p role="alert">Detail grup gagal dimuat.</p> :
          !info ? <p>Grup sudah penuh atau tidak tersedia.</p> : (
          <>
            <div className="flex items-center gap-4">
              {service && <Image src={service.icon} alt="" width={52} height={52} />}
              <div>
                <h1 className="text-2xl font-extrabold">{info.provider}</h1>
                <p className="text-sm text-slate-500">Grup #{info.id.slice(0,8)}</p>
              </div>
            </div>
            <div className="space-y-3 rounded-2xl bg-blue-50 p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-blue-700"><Users size={18} /> {info.capacity - info.occupied} dari {info.capacity} slot tersedia</p>
              <p><strong className="text-2xl font-extrabold">{formatRupiah(existing?.amount ?? info.price_idr)}</strong> / orang</p>
            </div>
            {existing ? (
              <Link className="block rounded-full bg-slate-900 py-4 text-center font-bold text-white" href={`/profile/payments/${existing.id}`}>
                {existing.status === "paid" ? "Lihat pembayaran" : "Lanjut ke pembayaran"}
              </Link>
            ) : info.occupied >= info.capacity ? <p>Semua slot sudah terisi.</p> : (
              <>
                <p className="text-sm leading-6 text-slate-600">Dengan menekan Gabung, kamu memesan satu slot. Total pembayaran mencakup tambahan kode unik Rp 1–999. Periksa total sebelum membayar.</p>
                <JoinButton key={info.provider + info.price_idr} id={info.id} price={info.price_idr} provider={info.provider} />
              </>
            )}
          </>
        )}
      </section>
    </StudentShell>
  );
}


