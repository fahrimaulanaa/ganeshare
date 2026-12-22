"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { LockKeyhole, Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveGroup } from "./actions";
import { services } from "./services";

const input = "mt-2 block h-12 w-full min-w-0 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export type Group = {
  id: string;
  revision: string;
  provider: string;
  price_idr: number;
  occupied: number;
  capacity: number;
};

export default function GroupForm({ group }: { group?: Group }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  return (
    <>
      <Button className="h-12 cursor-pointer rounded-full bg-slate-900 px-6 font-bold hover:bg-blue-700"
        onClick={() => { setMessage(""); dialog.current?.showModal(); }}>
        {group ? <><Pencil /> Edit Grup</> : <><Plus /> Buat Grup</>}
      </Button>
      {message === "saved" && <p role="status" className="text-sm font-semibold text-emerald-700">Grup berhasil disimpan.</p>}
      <dialog ref={dialog} aria-labelledby="group-title"
        onCancel={event => { if (pending) event.preventDefault(); }}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
        className="m-auto max-h-[92dvh] w-[min(94vw,540px)] rounded-[30px] bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/30 backdrop:backdrop-blur-sm sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 id="group-title" className="text-2xl font-extrabold tracking-tight">{group ? "Edit" : "Buat"} Grup Patungan</h2>
          <button aria-label="Tutup" disabled={pending} onClick={() => dialog.current?.close()} className="cursor-pointer rounded-full bg-slate-100 p-2"><X size={18} /></button>
        </div>
        <form autoComplete="off" method="post" className="space-y-5 text-sm font-semibold"
          onSubmit={async event => {
            event.preventDefault();
            if (pending) return;
            const form = event.currentTarget;
            const values = new FormData(form);
            setPending(true);
            setMessage("");
            try {
              const result = await saveGroup(values, group?.id, group?.revision);
              setMessage(result);
              if (result === "saved") dialog.current?.close();
            } catch {
              setMessage("Koneksi terputus. Periksa daftar grup sebelum mencoba lagi.");
            } finally {
              setPending(false);
            }
          }}>
          <fieldset disabled={pending} className="min-w-0 space-y-4">
            <legend className="mb-2">Layanan AI</legend>
            <div className="grid grid-cols-3 gap-2">
              {services.map(({ name, icon }) => (
                <label key={name} className="relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-slate-200 px-1 py-4 text-center text-xs has-checked:border-blue-500 has-checked:bg-blue-50 has-checked:text-blue-700 has-focus-visible:ring-2">
                  <input className="sr-only" type="radio" name="provider" value={name} defaultChecked={group?.provider === name} disabled={!!group?.occupied && group.provider !== name} required />
                  <Image alt="" src={icon} width={30} height={30} /> {name}
                </label>
              ))}
            </div>
            {group && <p className="text-xs font-medium text-slate-600">Kosongkan email dan password untuk mempertahankan akun. Isi keduanya jika mengganti layanan atau akun. Harga baru hanya berlaku untuk booking berikutnya.</p>}
            <label className="block">Email akun sharing
              <input className={input} type="email" name="account" required={!group} maxLength={254} placeholder="nama@contoh.com" autoComplete="off" />
            </label>
            <label className="block">Password akun sharing
              <input className={input} type="password" name="secret" required={!group} maxLength={1024} autoComplete="new-password" placeholder="Masukkan password akun" />
            </label>
            <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
              <label>Harga per orang (Rp)
                <input className={input} name="price" defaultValue={group?.price_idr} type="number" required min="1" max="2147483647" placeholder="50000" />
              </label>
              <label>Kapasitas (orang)
                <input className={input} name="capacity" defaultValue={group?.capacity} type="number" required min={group?.occupied || 1} max="32767" placeholder="5" />
              </label>
            </div>
          </fieldset>
          <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <LockKeyhole size={16} className="shrink-0" /> Email dan password disimpan terenkripsi.
          </p>
          {message && message !== "saved" && <p role="alert" className="text-red-700">{message}</p>}
          <Button type="submit" disabled={pending} className="h-13 w-full cursor-pointer rounded-full bg-slate-900 font-bold hover:bg-blue-700">
            {pending ? "Menyimpan…" : "Simpan Grup"}
          </Button>
        </form>
      </dialog>
    </>
  );
}
