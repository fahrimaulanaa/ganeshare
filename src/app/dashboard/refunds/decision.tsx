"use client";

import { useActionState, useState } from "react";
import { processRefund } from "./actions";

export default function Decision({ id, claim, readable }: { id: string; claim: boolean; readable: boolean }) {
  const [message, submit, pending] = useActionState(processRefund.bind(null, id), "");
  const [reject, setReject] = useState(!readable);
  const action = claim ? "processing" : reject ? "rejected" : "completed";
  return (
    <form action={submit} className="mt-4 space-y-3">
      <input type="hidden" name="action" value={action} />
      {!claim && <>
        {readable && <select aria-label="Keputusan" value={action} disabled={pending}
          onChange={e => setReject(e.target.value === "rejected")} className="rounded-xl border p-3">
          <option value="completed">Catat transfer</option>
          <option value="rejected">Tolak pengajuan</option>
        </select>}
        <label className="block font-semibold">{reject ? "Alasan penolakan untuk mahasiswa" : "Nomor referensi transfer"}
          <input key={action} name="note" required maxLength={300} disabled={pending} className="mt-2 block w-full rounded-xl border border-slate-200 p-3 font-normal" />
        </label>
        {!reject && <label className="flex items-start gap-2">
          <input className="mt-1" type="checkbox" name="confirmed" required disabled={pending} />
          Saya sudah mentransfer nominal di atas ke rekening ini dan memastikan transaksi berhasil.
        </label>}
      </>}
      {message && <p role="alert" className="text-rose-700">{message}</p>}
      <button disabled={pending} className={`cursor-pointer rounded-full px-5 py-3 font-bold text-white disabled:opacity-50 ${action === "rejected" ? "bg-rose-700" : "bg-slate-900"}`}>
        {pending ? "Menyimpan..." : claim ? "Ambil pengajuan" : reject ? "Konfirmasi penolakan" : "Tandai selesai"}
      </button>
    </form>
  );
}
