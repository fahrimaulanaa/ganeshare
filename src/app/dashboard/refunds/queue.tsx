import Link from "next/link";
import LivePayments from "@/components/shared/live-payments";
import { openRefund } from "@/lib/group-secrets";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils";
import Decision from "./decision";

const tabs = {
  pending: "Menunggu", processing: "Diproses", completed: "Selesai", rejected: "Ditolak",
};
type Status = keyof typeof tabs;
type Row = {
  booking_id: string; group_id: string; email: string; provider: string; amount: number;
  paid_at: string; created_at: string; resolved_at: string | null; status: Status;
  owner_id: string | null; sealed_bank: string | null; mine: boolean;
  reason: string | null; transfer_ref: string | null;
};
const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const time = (s: string) => date.format(new Date(s)) + " WIB";
const url = (status: string, page = 0, id = "") =>
  `/dashboard?tab=refunds&status=${status}&page=${page}${id ? "&refund=" + id : ""}`;

function Details({ row }: { row: Row }) {
  let account = null;
  try {
    if (row.owner_id && row.sealed_bank) account = openRefund(row.owner_id, row.booking_id, row.sealed_bank);
  } catch { /* Keep other requests accessible if a snapshot is unreadable. */ }
  return (
    <div className="mt-5 border-t border-slate-100 pt-4 text-sm">
      <p className="break-all text-slate-600">Booking {row.booking_id} · Dibayar {time(row.paid_at)}</p>
      {account ? (
        <dl className="mt-4 grid gap-4 rounded-2xl bg-blue-50 p-4 break-words lg:grid-cols-3">
          <div><dt>Bank</dt><dd className="mt-1 font-bold">{account.bank}</dd></div>
          <div><dt>Nomor rekening</dt><dd className="mt-1 font-bold tabular-nums select-all">{account.number}</dd></div>
          <div><dt>Pemilik rekening</dt><dd className="mt-1 font-bold">{account.holder}</dd></div>
        </dl>
      ) : <p role="alert" className="mt-3 text-rose-700">Rekening tidak dapat dibaca. Jangan lakukan transfer.</p>}
      {row.status === "pending" && <Decision key="claim" id={row.booking_id} claim readable={!!account} />}
      {row.status === "processing" && (row.mine
        ? <Decision key="resolve" id={row.booking_id} claim={false} readable={!!account} />
        : <p className="mt-4 font-bold text-amber-800">Sedang ditangani admin lain. Jangan lakukan transfer.</p>)}
      {row.resolved_at && <p className="mt-4 break-words">{tabs[row.status]} · {time(row.resolved_at)}<br />
        {row.reason ? "Alasan penolakan: " + row.reason : "Referensi transfer: " + row.transfer_ref}</p>}
    </div>
  );
}

export default async function RefundQueue(props: { status?: string; page?: string; refund?: string }) {
  const status = (Object.keys(tabs).find(key => key === props.status) ?? "pending") as Status;
  const page = /^\d{1,5}$/.test(props.page ?? "") ? Number(props.page) : 0;
  const id = props.refund && /^[a-f0-9-]{36}$/i.test(props.refund) ? props.refund : null;
  const client = await createClient();
  const { data, error } = await client.rpc("refund_admin", { p_status: status, p_page: page, p_id: id, p_action: "list", p_note: null });
  const rows: Row[] = data ?? [];
  return (
    <section className="space-y-4">
      {!id && <LivePayments />}
      <p className="rounded-2xl bg-white p-5 text-sm leading-6 text-slate-700">
        Ambil pengajuan sebelum transfer. Periksa rekening saat pengajuan dan nominal yang dibayar, termasuk kode unik.
        Lakukan transfer manual melalui bank, lalu catat referensinya di tab Diproses. Ganeshare tidak mengirim uang otomatis.
      </p>
      <nav aria-label="Status pengembalian dana" className="flex flex-wrap gap-2">
        {Object.entries(tabs).map(([key, label]) => <Link key={key} href={url(key)} aria-current={key === status ? "page" : undefined}
          className="rounded-full bg-white px-4 py-3 text-sm font-bold aria-[current=page]:bg-slate-900 aria-[current=page]:text-white">{label}</Link>)}
      </nav>
      {error ? <p role="alert">Pengajuan gagal dimuat. Coba lagi.</p> : <>
        {id && !rows.some(row => row.booking_id === id) && <p role="status">Pengajuan tidak ada di halaman ini. Periksa status terbaru.</p>}
        {!rows.length && <p className="rounded-3xl bg-white p-8 text-center text-slate-500">Belum ada pengajuan di halaman ini.</p>}
        {rows.slice(0,10).map(row => (
          <article key={row.booking_id} className="rounded-3xl bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <h2 className="break-all font-bold">{row.email}</h2>
                <p className="text-sm text-slate-600">{row.provider} · Grup #{row.group_id.slice(0,8)} · {time(row.created_at)}</p>
              </div>
              <strong className="text-lg">{formatRupiah(row.amount)}</strong>
              <Link prefetch={false} scroll={false} className="text-sm font-bold text-blue-700"
                href={url(status,page,id === row.booking_id ? "" : row.booking_id)}>
                {id === row.booking_id ? "Tutup detail" : "Lihat rekening"}
              </Link>
            </div>
            {id === row.booking_id && <Details row={row} />}
          </article>
        ))}
        <div className="flex justify-between text-sm font-bold text-blue-700">
          {page > 0 && <Link href={url(status,page-1)}>Sebelumnya</Link>}
          {rows.length > 10 && <Link className="ml-auto" href={url(status,page+1)}>Berikutnya</Link>}
        </div>
      </>}
    </section>
  );
}
