"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { formatRupiah } from "@/lib/utils";
import { reviewProof } from "./review";

const labels = { superseded: "Lunas otomatis", pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak" };
export type Proof = {
  booking_id: string;
  revision: string;
  status: keyof typeof labels;
  reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  group_bookings: { email: string; amount: number; group_id: string; sharing_groups: { provider: string } };
};
const pill = "cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

function Review({ proof, notify }: { proof: Proof; notify: (text: string) => void }) {
  const [open,setOpen] = useState(false);
  const [loaded,setLoaded] = useState(false);
  const [invalid,setInvalid] = useState(false);
  const [reason,setReason] = useState("");
  const [error,setError] = useState("");
  const [pending,start] = useTransition();
  const booking = proof.group_bookings;
  const url = `/profile/payments/${proof.booking_id}/proof?revision=${proof.revision}`;
  function decide(approve: boolean) {
    if (pending) return;
    const prompt = approve
      ? `Dana ${formatRupiah(booking.amount)} untuk ${booking.email} sudah diterima dan nomor referensinya belum digunakan? Booking akan menjadi lunas.`
      : `Tolak bukti ${booking.email} dan kirim alasan ini ke mahasiswa?`;
    if (!window.confirm(prompt)) return;
    start(async () => {
      try {
        const result = await reviewProof(proof.booking_id,proof.revision,approve ? "approved" : "rejected",reason);
        if (result !== "saved") return setError(result);
        notify(approve ? "Pembayaran disetujui dan booking sudah lunas." : "Bukti ditolak. Mahasiswa dapat mengunggah ulang.");
      } catch {
        setError("Periksa status terbaru sebelum mencoba lagi.");
      }
    });
  }
  return (
    <li className="space-y-4 py-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="font-bold break-all">{booking.email}</p>
          <p>{booking.sharing_groups.provider} #{booking.group_id.slice(0,8)} · <strong>{formatRupiah(booking.amount)}</strong></p>
          <p className="text-xs text-slate-600">Booking #{proof.booking_id.slice(0,8)} · {new Date(proof.submitted_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})} WIB</p>
        </div>
        <button className={pill + " bg-blue-50 text-blue-700"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Tutup bukti" : "Lihat bukti"}
        </button>
      </div>
      {proof.reason && <p>Alasan penolakan: {proof.reason}</p>}
      {open && <div className="space-y-4 rounded-2xl bg-slate-50 p-4">
        {invalid ? <p role="alert">Bukti tidak dapat dibuka. Muat ulang atau minta unggahan baru.</p> :
          <a href={url} target="_blank" rel="noreferrer" aria-label="Buka bukti ukuran penuh">
            <Image src={url} alt="Bukti transfer QRIS" unoptimized width={600} height={800}
              className="mx-auto max-h-[55vh] w-auto max-w-full rounded-xl object-contain"
              onLoad={() => setLoaded(true)} onError={() => setInvalid(true)} />
          </a>}
        {proof.status === "pending" && <>
          <p>Cocokkan nominal, waktu dan nomor referensi dengan transaksi masuk di akun merchant sebelum menyetujui.</p>
          <label className="block font-semibold">Alasan jika ditolak
            <textarea value={reason} maxLength={300} onChange={e => setReason(e.target.value)}
              className="mt-2 block w-full rounded-xl border border-slate-200 bg-white p-3 font-normal"
              placeholder="Misalnya, nomor referensi tidak terbaca." />
          </label>
          <div className="flex flex-wrap gap-3">
            <button disabled={pending || !loaded || invalid || !!reason.trim()} onClick={() => decide(true)}
              className={pill + " bg-emerald-700 text-white"}>Setujui pembayaran</button>
            <button disabled={pending || !reason.trim()} onClick={() => decide(false)}
              className={pill + " bg-rose-100 text-rose-800"}>Tolak bukti</button>
          </div>
          {error && <p role="alert" className="text-rose-700">{error}</p>}
        </>}
      </div>}
    </li>
  );
}

export default function ReviewList({ proofs }: { proofs: Proof[] }) {
  const [filter,setFilter] = useState("pending");
  const [message,setMessage] = useState("");
  const rows = proofs.filter(row => row.status === filter);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {Object.entries(labels).map(([key,label]) => (
          <button key={key} className={pill + " bg-slate-100 aria-pressed:bg-slate-900 aria-pressed:text-white"}
            aria-pressed={key === filter} onClick={() => {setFilter(key);setMessage("");}}>
            {label} ({proofs.filter(row => row.status === key).length})
          </button>
        ))}
      </div>
      {message && <p role="status" className="mt-4 text-sm font-semibold text-blue-700">{message}</p>}
      <ul className="mt-4 divide-y divide-slate-100">
        {rows.map(row => <Review key={row.revision} proof={row} notify={setMessage} />)}
      </ul>
      {!rows.length && <p className="py-7 text-center text-sm text-slate-500">Tidak ada bukti pembayaran untuk status ini.</p>}
    </>
  );
}

