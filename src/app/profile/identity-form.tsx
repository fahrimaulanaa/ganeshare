"use client";

import Image from "next/image";
import { Camera, UserRound } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { usernameHint } from "@/lib/auth";
import { saveIdentity, sendMyReset } from "./identity-actions";

export default function IdentityForm({ photo, username, choose }: {
  photo: string | null; username: string | null; choose: boolean;
}) {
  const [result, save, pending] = useActionState(saveIdentity, "");
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const image = remove ? null : file ? preview : photo;
  return (
    <form method="post" onChange={() => setDirty(true)} onSubmit={event => {
      event.preventDefault();
      if (pending || error) return;
      const values = new FormData(event.currentTarget);
      setDirty(false);
      startTransition(() => save(values));
    }}>
      <fieldset disabled={pending} className="min-w-0 space-y-5 border-b border-slate-100 pb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid size-20 place-items-center overflow-hidden rounded-full bg-blue-50 text-blue-700">
            {image ? <Image unoptimized width={80} height={80} className="size-20 object-cover" src={image} alt="Foto profil" /> : <UserRound size={32} />}
          </div>
          <div>
            <input type="hidden" name="remove" value={remove ? "yes" : "no"} />
            <input ref={input} type="file" name="photo" className="hidden" accept="image/jpeg,image/png,image/webp"
              onChange={event => {
                const selected = event.target.files?.[0];
                if (!selected) return;
                if (selected.size > 2 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(selected.type)) {
                  event.target.value = "";
                  setFile(null);
                  setError("Gunakan JPG, PNG, atau WebP maksimal 2 MB.");
                  return;
                }
                setError(""); setRemove(false); setFile(selected);
              }} />
            <button type="button" className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-blue-50 px-4 py-3 font-bold text-blue-700"
              onClick={() => input.current?.click()}><Camera size={17} />{image ? "Ganti foto" : "Pilih foto"}</button>
            {(image || remove) && <button type="button" className="ml-3 cursor-pointer font-semibold text-rose-700"
              onClick={() => {
                if (input.current) input.current.value = "";
                setDirty(true); setFile(null); setRemove(!remove && !!photo); setError("");
              }}>{remove ? "Batalkan" : "Hapus"}</button>}
            <p className="mt-2 text-xs text-slate-600">JPG, PNG, atau WebP hingga 2 MB.</p>
          </div>
        </div>
        <label className="block font-semibold">Username
          <input name="username" defaultValue={username ?? ""} autoCapitalize="none" minLength={3} maxLength={24}
            placeholder="Contoh: ganesha_24" className="mt-2 block h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 font-normal" />
        </label>
        <p className="text-xs text-slate-600">{usernameHint}</p>
        {choose && !username && <p role="alert">Username saat pendaftaran belum bisa disimpan. Pilih username lain.</p>}
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        {!dirty && !pending && result && <p role="status" className={result === "saved" ? "text-emerald-700" : "text-rose-700"}>
          {result === "saved" ? "Profil tersimpan." : result}
        </p>}
        <button disabled={!!error || pending} className="cursor-pointer rounded-full bg-slate-900 px-6 py-3 font-bold text-white disabled:opacity-50">
          {pending ? "Menyimpan…" : "Simpan profil"}
        </button>
      </fieldset>
    </form>
  );
}

export function PasswordReset() {
  const [result, send, sending] = useActionState(sendMyReset, "");
  return (
    <form action={send}>
      <button disabled={sending} className="cursor-pointer font-semibold text-blue-700 disabled:opacity-50">
        {sending ? "Mengirim…" : "Kirim tautan reset password"}
      </button>
      {result && <p role="status" className="mt-2">{result === "sent" ? "Cek kotak masuk atau spam email ITB kamu untuk mengatur password baru." : result}</p>}
    </form>
  );
}
