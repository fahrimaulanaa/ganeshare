"use client";

import { useVisiblePoll } from "@/components/shared/live-payments";
import { useEffect, useRef, useState, useTransition } from "react";
import { formatRupiah } from "@/lib/utils";
import { merchantAction } from "./merchant-actions";

type Device = { id:string; name:string; last_seen:string|null; revoked_at:string|null; paired_at:string };
type Payment = {
  device_id:string; event_id:string; amount:number; notification_at:string; name:string;
  booking_id:string|null; email:string|null; status:string; booking_status:string|null; pending:boolean;
};
type Data = { devices:Device[]; events:Payment[] };
const label: Record<string,string> = {
  matched:"Kandidat cocok",unmatched:"Periksa manual · tanpa kandidat",requires_review:"Periksa manual",
  auto_paid:"Lunas otomatis",confirmed:"Diverifikasi",dismissed:"Diarsipkan"
};
const date = (s:string) => new Date(s).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB";
const button = "rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-bold text-blue-700 disabled:opacity-40";

export default function MerchantPanel() {
  const [data,setData] = useState<Data>();
  const [offset,setOffset] = useState(0);
  const [code,setCode] = useState("");
  const [message,setMessage] = useState("");
  const [busy,start] = useTransition();

  const request = useRef(0);
  const [stale,setStale] = useState(false);
  async function load(skip:number, background=false) {
    const number = ++request.current;
    const form = new FormData();
    form.set("op","list");
    form.set("offset",String(skip));
    const result = await merchantAction(form).catch(() => null);
    if (number !== request.current) return;
    if (!result) { setStale(true); return; }
    setStale(false);
    if (background && result.error) setStale(true);
    if (result.error) { setMessage(result.error); setData(undefined); return; }
    setOffset(skip);
    setData(result.data);
  }
  useEffect(() => { start(() => load(0)); },[]);
  useVisiblePoll(() => load(offset,true),5000,busy);
  useEffect(() => {
    if (!code) return;
    const timer = setTimeout(() => setCode(""),300000);
    return () => clearTimeout(timer);
  },[code]);

  function submit(op:string,device="",item?:Payment,reference="") {
    if (op==="confirm" && !window.confirm("Mutasi resmi sesuai nominal, waktu dan pemilik booking? Pastikan referensi belum dipakai termasuk pada bukti manual. Pelunasan tidak dapat dibatalkan.")) return;
    if (op==="revoke" && !window.confirm("Cabut akses perangkat ini sekarang?")) return;
    if (op==="dismiss" && !window.confirm("Arsipkan sinyal ini tanpa mengubah booking?")) return;
    start(async () => {
      const form = new FormData();
      form.set("op",op);
      form.set("device",device);
      form.set("reference",reference);
      if (item) {
        form.set("event",item.event_id);
        form.set("booking",item.booking_id ?? "");
      }
      const result = await merchantAction(form);
      setMessage(result.error ?? "Perubahan tersimpan.");
      setCode(result.code ?? "");
      await load(offset);
    });
  }

  return <section className="space-y-5 rounded-[26px] bg-white p-5 shadow-sm sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-extrabold">Ganeshare Listener</h2>
      <button className={button} disabled={busy} onClick={()=>{setMessage("");start(()=>load(0));}}>Muat ulang</button>
    </div>
    <p className="text-sm text-slate-600">Hubungkan aplikasi versi produksi. Satu kode berlaku 5 menit dan hanya bisa digunakan sekali. Kode baru menggantikan kode Anda sebelumnya.</p>
    <fieldset disabled={busy} className="space-y-3">
      <button className={button} onClick={()=>submit("issue")}>+ Hubungkan perangkat baru</button>
      {data?.devices.map(d=><div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-4 text-sm">
        <div><strong>{d.name} · {d.id.slice(0,8)}</strong> · {d.revoked_at?"Dicabut":"Terdaftar"}
          <p>Kontak terakhir {date(d.last_seen ?? d.paired_at)}</p></div>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={()=>submit("issue",d.id)}>Kode sambung ulang</button>
          {!d.revoked_at && <button className={button} onClick={()=>submit("revoke",d.id)}>Cabut akses</button>}
        </div>
      </div>)}
      {code && <div className="rounded-xl bg-blue-50 p-4 text-sm">Masukkan kode ini di HP admin
        <code className="block select-all break-all py-2 font-bold">{code}</code>
        <button onClick={()=>setCode("")}>Sembunyikan</button></div>}
    </fieldset>
    <p role="status" className="text-sm">{busy?"Memuat…":stale?"Pembaruan tertunda. Mencoba lagi…":message}</p>
    <h3 className="font-bold">Notifikasi pembayaran</h3>
    <p className="rounded-xl bg-amber-50 p-3 text-sm">Pembayaran baru yang cocok dengan satu tagihan aktif dilunasi otomatis setelah pemeriksaan server. Untuk sinyal ambigu atau tanpa kandidat, periksa mutasi resmi dan bukti pembayaran di bawah.</p>
    {data?.events.length===0 && <p className="text-sm">Belum ada transaksi pada halaman ini.</p>}
    {data?.events.map(item=><fieldset disabled={busy} key={item.device_id+item.event_id} className="space-y-2 border-t py-4 text-sm">
      <div className="flex flex-wrap justify-between gap-2"><strong className="text-lg">{formatRupiah(item.amount)}</strong>
        <span className="rounded-xl bg-blue-50 px-3 py-1 font-bold text-blue-800">{label[item.status]}</span></div>
      <p>{date(item.notification_at)} · {item.name} · #{item.event_id.slice(0,8)}</p>
      {item.booking_id && <p className="break-all">Booking #{item.booking_id.slice(0,8)} · {item.email} · {item.pending?"Bukti tertunda":item.booking_status==="booked"?"Belum lunas":item.booking_status==="paid"?"Lunas":"Dibatalkan"}</p>}
      {item.status==="matched" && item.booking_status==="booked" && !item.pending &&
        <form className="flex flex-wrap gap-2" onSubmit={e=>{
          e.preventDefault();
          submit("confirm",item.device_id,item,String(new FormData(e.currentTarget).get("reference")));
        }}>
          <input required name="reference" pattern="[a-zA-Z0-9\-]{6,80}" placeholder="Referensi mutasi resmi" aria-label="Referensi mutasi resmi" className="min-w-0 rounded-xl border p-2"/>
          <button className={button}>Verifikasi dan lunasi</button>
        </form>}
      {!["auto_paid","confirmed","dismissed"].includes(item.status) &&
        <button className="font-bold text-slate-600" onClick={()=>submit("dismiss",item.device_id,item)}>Arsipkan tanpa melunasi</button>}
    </fieldset>)}
    <div className="flex gap-2">
      <button className={button} disabled={busy || !offset} onClick={()=>start(()=>load(offset-25))}>Sebelumnya</button>
      <button className={button} disabled={busy || data?.events.length!==25} onClick={()=>start(()=>load(offset+25))}>Berikutnya</button>
    </div>
  </section>;
}


