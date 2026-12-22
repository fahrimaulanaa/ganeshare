"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";

export default function Upload({ id, revision }: { id: string; revision?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status">Bukti terkirim. Menunggu verifikasi admin.</p>;
  return (
    <form className="space-y-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-5 text-sm" method="post"
      onSubmit={async event => {
        event.preventDefault();
        if (pending) return;
        const file = new FormData(event.currentTarget).get("proof");
        if (!(file instanceof File) || !file.size || file.size > 5*1024*1024) {
          return setMessage("Pilih gambar berukuran maksimal 5 MB.");
        }
        setPending(true);
        setMessage("");
        try {
          const res = await fetch(`/profile/payments/${id}/proof`, {
            method: "POST", body: file, redirect: "error",
            headers: revision ? { "x-proof-revision": revision } : {},
          });
          const result = await res.json();
          if (!res.ok || !result.ok) return setMessage(result.message || "Unggahan gagal.");
          setSent(true);
          router.refresh();
        } catch {
          setMessage("Muat ulang untuk memeriksa status unggahan dan sesi login.");
        } finally { setPending(false); }
      }}>
      <label className="block font-bold">Bukti pembayaran
        <input type="file" required name="proof" accept="image/png,image/jpeg,image/webp" disabled={pending}
          className="mt-3 block w-full truncate font-normal file:mr-3 file:cursor-pointer file:rounded-full file:bg-white file:px-4 file:py-2 file:font-semibold" />
      </label>
      <p className="text-xs leading-5 text-slate-600">JPG, PNG atau WebP hingga 5 MB. Pastikan nominal, waktu, dan nomor referensi terbaca. Tutupi saldo dan informasi pribadi lain.</p>
      {message && <p role="alert" className="text-rose-700">{message}</p>}
      <button disabled={pending} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-blue-600 py-3 font-bold text-white disabled:opacity-60">
        <UploadCloud size={18} /> {pending ? "Mengunggah…" : revision ? "Unggah ulang bukti" : "Kirim bukti pembayaran"}
      </button>
    </form>
  );
}
