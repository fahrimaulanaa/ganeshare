"use client";

import { useState } from "react";
import { submitBank } from "./actions";

const input = "mt-2 block h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 font-normal";
export default function BankForm({ booking }: { booking: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  if (message === "saved") return <p role="status">Rekening sudah tersimpan.</p>;
  return (
    <details className="my-4">
      <summary className="cursor-pointer font-bold text-blue-700">Tambahkan rekening bank</summary>
      <form className="mt-4 space-y-4 font-semibold" autoComplete="off" method="post"
        onSubmit={async event => {
          event.preventDefault();
          if (pending) return;
          const form = event.currentTarget;
          const values = new FormData(form);
          setPending(true);
          try {
            const result = await submitBank(booking, values);
            if (result === "saved") form.reset();
            setMessage(result);
          } catch {
            setMessage("Koneksi terputus. Muat ulang untuk memeriksa status.");
          } finally { setPending(false); }
        }}>
        <label className="block">Nama bank<input className={input} name="bank" maxLength={80} required /></label>
        <label className="block">Nama pemilik rekening<input className={input} name="holder" maxLength={120} required /></label>
        <label className="block">Nomor rekening<input className={input} name="number" inputMode="numeric" pattern="[0-9]{5,30}" required /></label>
        <p className="text-xs font-normal text-slate-600">Periksa kembali sebelum menyimpan. Rekening hanya dapat ditambahkan sekali untuk pembayaran ini.</p>
        {message && <p role="alert" className="text-rose-700">{message}</p>}
        <button disabled={pending} className="cursor-pointer rounded-full bg-slate-900 px-6 py-3 text-white">{pending ? "Menyimpan…" : "Simpan rekening"}</button>
      </form>
    </details>
  );
}
