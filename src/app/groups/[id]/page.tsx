import Image from "next/image";
import LivePayments from "@/components/shared/live-payments";
import Link from "next/link";
import { ArrowLeft, CircleCheck, Clock, Users } from "lucide-react";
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
    client.from("sharing_groups").select("id,provider,price_idr,capacity,occupied,paid_count").eq("id", id).maybeSingle(),
    client.from("my_payments").select("id,status,amount").eq("group_id", id).neq("status", "cancelled").maybeSingle(),
  ]);
  const info = group.data;
  const existing = booking.data;
  const service = services.find(item => item.name === info?.provider);
  return (
    <StudentShell>
      {info && <LivePayments />}
      <div className={info && !booking.error ? "mx-auto grid max-w-lg items-start gap-6 lg:max-w-4xl lg:grid-cols-[minmax(0,32rem)_1fr]" : "mx-auto max-w-lg"}>
      <section className="space-y-6 rounded-[30px] bg-white p-6 shadow-xl shadow-slate-900/10 sm:p-10">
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
      {info && !booking.error && <MemberStatus occupied={info.occupied} paid={info.paid_count} />}
      </div>
    </StudentShell>
  );
}

function MemberStatus({ occupied, paid }: { occupied: number; paid: number }) {
  return (
    <aside className="rounded-[30px] bg-white p-6 shadow-xl shadow-slate-900/10 sm:p-8">
      <h2 className="text-xl font-extrabold">Anggota grup</h2>
      <div className="mt-5 grid grid-cols-2 gap-3 text-sm font-semibold">
        <p className="rounded-2xl bg-green-50 p-3 text-green-800">
          <strong className="block text-2xl">{paid}</strong> Sudah bayar
        </p>
        <p className="rounded-2xl bg-yellow-100 p-3 text-yellow-900">
          <strong className="block text-2xl">{occupied - paid}</strong> Booking
        </p>
      </div>
      {occupied === 0 ? (
        <p className="mt-5 text-sm text-slate-600">Belum ada anggota.</p>
      ) : (
        <ul className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {Array.from({ length: occupied }, (_, index) => (
            <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm font-semibold">
              Mahasiswa {index + 1}
              {index < paid ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs text-green-800">
                  <CircleCheck size={15} /> Sudah bayar
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1.5 text-xs text-yellow-900">
                  <Clock size={15} /> Booking
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}


