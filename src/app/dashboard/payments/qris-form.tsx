"use client";

import { useState, useTransition } from "react";
import { saveQris } from "./actions";

export default function QrisForm({ payload, revision, updated }: {
  payload: string; revision: string; updated: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const button = "cursor-pointer rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white disabled:opacity-60";
  return (
    <div className="mt-6 space-y-4 text-sm">
      <p className="text-slate-600">{updated ? "Terakhir disimpan " + new Date(updated).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB" : payload ? "Menggunakan konfigurasi awal server." : "QRIS belum diatur."}</p>
      {!editing ? (
        <button className={button} onClick={() => { setMessage(""); setEditing(true); }}>Edit payload QRIS</button>
      ) : (
        <form method="post" className="space-y-4" onSubmit={event => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get("payload"));
          if (!window.confirm("Gunakan QRIS ini sebagai tujuan pembayaran Ganeshare?")) return;
          setMessage("");
          start(async () => {
            try {
              const result = await saveQris(revision, value);
              if (result === "saved") setEditing(false);
              setMessage(result);
            } catch {
              setMessage("Periksa kembali pengaturan sebelum mencoba lagi.");
            }
          });
        }}>
          <label className="block font-semibold">Payload QRIS statis
            <textarea name="payload" defaultValue={payload} required maxLength={1500} rows={6}
              spellCheck={false} autoComplete="off" disabled={pending}
              className="mt-2 block w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm font-normal break-all" />
          </label>
          <div className="flex gap-4">
            <button disabled={pending} className={button}>{pending ? "Menyimpan…" : "Simpan QRIS"}</button>
            <button type="button" disabled={pending} className="cursor-pointer font-semibold" onClick={() => { setMessage(""); setEditing(false); }}>Batal</button>
          </div>
        </form>
      )}
      {message && <p role="status" className={message === "saved" ? "text-emerald-700" : "text-red-700"}>
        {message === "saved" ? "Payload QRIS berhasil disimpan." : message}
      </p>}
    </div>
  );
}
