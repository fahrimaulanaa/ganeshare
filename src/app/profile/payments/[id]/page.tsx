import LivePayments from "@/components/shared/live-payments";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import StudentShell from "@/components/shared/student-shell";
import { studentClient } from "@/lib/supabase/student";
import { formatRupiah } from "@/lib/utils";
import QrisPanel from "./qris-panel";
import Upload from "./upload";

export const metadata = { title: "Pembayaran | Ganeshare" };

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await studentClient();
  const { data, error } = await client.from("my_payments")
    .select("id,group_id,provider,amount,status,booked_at").eq("id", id).maybeSingle();
  const { data: booking } = await client.from("group_bookings").select("base_amount").eq("id", id).maybeSingle();
  const { data: proof, error: proofError } = await client.from("payment_proofs")
    .select("status,reason,revision").eq("booking_id", id).maybeSingle();
  return (
    <StudentShell>
      <section className="mx-auto max-w-lg space-y-6 rounded-[30px] bg-white p-6 shadow-xl shadow-slate-900/10 sm:p-10">
        <h1 className="flex items-center gap-3 text-2xl font-extrabold"><ReceiptText className="text-blue-600" /> Pembayaran</h1>
        {error || !data ? <p role="alert">Pembayaran tidak tersedia.</p> : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <strong>{data.provider} · #{data.group_id.slice(0,8)}</strong>
              <span aria-live="polite" className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold">
                {data.status === "paid" ? "Lunas" : data.status === "cancelled" ? "Dibatalkan" :
                  proof?.status === "pending" ? "Menunggu verifikasi" : proof?.status === "rejected" ? "Bukti ditolak" : "Belum bayar"}
              </span>
            </div>
            <div className="rounded-2xl bg-blue-50 p-5">
              <p className="mb-1 text-sm text-slate-600">Total pembayaran · 1 slot</p>
              <strong className="text-3xl font-extrabold">{formatRupiah(data.amount)}</strong>
              {booking?.base_amount && data.amount > booking.base_amount && <p className="mt-2 text-sm">Harga {formatRupiah(booking.base_amount)} + kode unik {formatRupiah(data.amount - booking.base_amount)}. Bayar tepat sesuai total.</p>}
            </div>
            <p className="text-sm text-slate-600">Booking #{data.id.slice(0,8)} · {new Date(data.booked_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })} WIB</p>
            {data.status === "booked" && <LivePayments id={data.id} proof={proof?.status} revision={proof?.revision} />}
            {data.status === "booked" && (proofError ? <p role="alert">Status bukti gagal dimuat. Muat ulang sebelum membayar.</p>
              : proof?.status === "pending" ? (
                <div className="space-y-4 rounded-2xl bg-amber-50 p-5 text-sm">
                  <p>Bukti sudah diterima dan sedang menunggu verifikasi admin. Jangan melakukan pembayaran ulang.</p>
                  
                </div>
              ) : (
                <>
                  {proof ? <p className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">Bukti ditolak. {proof.reason} Unggah ulang bukti transaksi yang sama tanpa membayar lagi.</p>
                    : <QrisPanel id={data.id} amount={data.amount} />}
                  <Upload id={data.id} revision={proof?.revision} />
                </>
              ))}
          </>
        )}
        <Link href="/profile?tab=payments" className="block text-sm font-bold text-blue-700">Lihat semua pembayaran →</Link>
      </section>
    </StudentShell>
  );
}



