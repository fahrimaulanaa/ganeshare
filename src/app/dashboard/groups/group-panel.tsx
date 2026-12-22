"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trash2, UserPlus } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import GroupForm, { type Group } from "./group-form";
import { services } from "./services";
import { manageGroup } from "./actions";

const labels = { booked: "Belum bayar", paid: "Lunas", cancelled: "Dibatalkan" };
const colors = {
  booked: "bg-amber-50 text-amber-800",
  paid: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-600",
};
type Booking = {
  id: string;
  email: string;
  status: keyof typeof labels;
  amount: number;
  booked_at: string;
  resolved_at: string | null;
};
const date = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});
const card = "rounded-[26px] bg-white p-5 shadow-sm sm:p-7";
const pill = "cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

export default function GroupPanel({ group, bookings }: { group: Group; bookings: Booking[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [filter, setFilter] = useState("all");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const ai = services.find(service => service.name === group.provider);
  const remaining = group.capacity - group.occupied;
  const unpaid = bookings.filter(row => row.status === "booked").length;
  const paid = bookings.filter(row => row.status === "paid").length;
  const rows = bookings.filter(row => filter === "all" || row.status === filter);

  function run(operation: string, value: string, prompt?: string) {
    if (pending || (prompt && !window.confirm(prompt))) return;
    setMessage("");
    start(async () => {
      try {
        const result = await manageGroup(group.id, operation, value);
        if (result !== "saved") return setMessage(result);
        if (operation === "delete") return router.replace("/dashboard?tab=groups");
        setEmail("");
        setFilter("all");
        setMessage(operation === "book" ? "Booking berhasil dicatat." : "Status booking diperbarui.");
      } catch {
        setMessage("Koneksi terputus. Muat ulang untuk memeriksa status.");
      }
    });
  }

  return (
    <>
      <section className={card}>
        <div className="flex flex-wrap items-center gap-4">
          {ai && <Image alt="" src={ai.icon} width={44} height={44} />}
          <div className="mr-auto">
            <h2 className="text-xl font-extrabold">{group.provider}</h2>
            <p className="mt-1 text-sm text-slate-600">#{group.id.slice(0,8)} · {formatRupiah(group.price_idr)} / orang</p>
          </div>
          <GroupForm key={group.revision} group={group} />
          <button disabled={pending || group.occupied > 0} className={`${pill} inline-flex items-center gap-2 bg-rose-50 text-rose-700`}
            onClick={() => run("delete", group.revision, `Hapus grup ${group.provider} #${group.id.slice(0,8)} beserta akun tersimpan dan riwayat pembatalan? Tindakan ini permanen.`)}>
            <Trash2 size={16} /> Hapus Grup
          </button>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["Kapasitas", group.capacity, "bg-slate-50"],
            ["Slot tersisa", remaining, "bg-blue-50 text-blue-800"],
            ["Belum bayar", unpaid, "bg-amber-50 text-amber-800"],
            ["Lunas", paid, "bg-emerald-50 text-emerald-800"],
          ].map(([label, count, tone]) => (
            <div key={label} className={`rounded-2xl p-4 ${tone}`}>
              <p className="text-sm font-medium">{label}</p>
              <strong className="mt-1 block text-2xl">{count}</strong>
            </div>
          ))}
        </div>
        {group.occupied > 0 && <p className="mt-4 text-xs text-slate-600">Grup dengan booking aktif atau anggota lunas tidak dapat dihapus.</p>}
      </section>
      <section className={card} aria-busy={pending}>
        <h2 className="text-lg font-bold">Anggota dan booking</h2>
        {remaining > 0 ? (
          <form className="mt-4 flex flex-wrap gap-3" onSubmit={event => {
            event.preventDefault();
            run("book", email);
          }}>
            <input type="email" aria-label="Email mahasiswa" required maxLength={254} value={email}
              onChange={event => setEmail(event.target.value)} placeholder="nama@mahasiswa.itb.ac.id"
              className="min-w-0 flex-1 basis-56 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm" />
            <button disabled={pending} className={`${pill} inline-flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700`}>
              <UserPlus size={16} /> Catat Booking
            </button>
          </form>
        ) : <p className="mt-3 text-sm text-slate-600">Semua slot terisi.</p>}
        {message && <p role="status" className="mt-4 text-sm font-semibold">{message}</p>}
        <div className="my-5 flex flex-wrap gap-2">
          {Object.entries({ all: "Semua", ...labels }).map(([id,label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}
              className={`${pill} bg-slate-100 text-slate-600 aria-pressed:bg-slate-900 aria-pressed:text-white`}>{label}</button>
          ))}
        </div>
        {!rows.length && <p className="border-t border-slate-100 py-8 text-center text-sm text-slate-500">Belum ada booking untuk pilihan ini.</p>}
        <ul className="divide-y divide-slate-100">
          {rows.map(row => (
            <li key={row.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
              <div className="mr-auto min-w-0">
                <p className="font-semibold break-all">{row.email}</p>
                <p className="mt-1 text-xs text-slate-600">Booking {date.format(new Date(row.booked_at))} WIB</p>
                {row.resolved_at && <p className="mt-1 text-xs text-slate-600">{labels[row.status]} {date.format(new Date(row.resolved_at))} WIB</p>}
              </div>
              <strong>{formatRupiah(row.amount)}</strong>
              <span className={`rounded-full px-3 py-2 text-xs font-bold ${colors[row.status]}`}>{labels[row.status]}</span>
              {row.status === "booked" && (
                <div className="flex flex-wrap gap-3">
                  <button disabled={pending} className="cursor-pointer font-bold text-blue-700"
                    onClick={() => run("paid", row.id, `Sudah memeriksa bukti pembayaran ${formatRupiah(row.amount)} dari ${row.email}? Status lunas tidak dapat dibatalkan.`)}>
                    Tandai Lunas
                  </button>
                  <button disabled={pending} className="cursor-pointer font-semibold text-rose-700"
                    onClick={() => run("cancelled", row.id, `Batalkan booking ${row.email} dan kembalikan satu slot?`)}>
                    Batalkan
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
