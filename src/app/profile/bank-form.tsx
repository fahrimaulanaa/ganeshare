"use client";

import { Popover } from "radix-ui";
import { Check, ChevronDown, Landmark, Search } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { findBank, searchBanks } from "./banks";
import { saveBank, requestRefund } from "./actions";

const input = "mt-2 block h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 font-normal";

const button = "cursor-pointer rounded-full bg-slate-900 px-6 py-3 text-white disabled:opacity-50";

export default function BankForm({ account }: {
  account: { bank: string; holder: string; number: string; revision: string } | null;
}) {
  const [message, action, pending] = useActionState(saveBank, "");
  const [dirty, setDirty] = useState(false);
  return (
    <form className="space-y-4 font-semibold" autoComplete="off" method="post"
      onChange={() => setDirty(true)} onSubmit={event => {
        event.preventDefault();
        if (pending) return;
        const values = new FormData(event.currentTarget);
        setDirty(false);
        startTransition(() => action(values));
      }}>
      <input type="hidden" name="revision" value={account?.revision ?? ""} />
      <BankFields key={account?.revision ?? "new"} account={account} pending={pending} onChange={() => setDirty(true)} />
      {!dirty && !pending && message && <p role="status" className={message === "saved" ? "text-emerald-700" : "text-rose-700"}>
        {message === "saved" ? "Rekening tersimpan." : message}
      </p>}
      <button disabled={pending} className={button}>{pending ? "Menyimpan..." : account ? "Simpan perubahan" : "Simpan rekening"}</button>
    </form>
  );
}

export function RefundButton({ booking, revision }: { booking: string; revision: string }) {
  const [message, action, pending] = useActionState(requestRefund.bind(null, booking, revision), "");
  return (
    <form action={action} className="space-y-2">
      <button className={button} disabled={pending}>{pending ? "Mengajukan..." : "Ajukan pengembalian dana"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

function BankFields({ account, pending, onChange }: {
  onChange: () => void;
  account: { bank: string; number: string; holder: string } | null;
  pending: boolean;
}) {
  const saved = findBank(account?.bank ?? "");
  const [bank, setBank] = useState(saved?.[0] ?? "");
  const [other, setOther] = useState(Boolean(account?.bank && !saved));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState(false);
  const results = searchBanks(query);
  const selected = findBank(bank);

  function choose(name: string) {
    setBank(name);
    setOther(!name);
    setError(false);
    setOpen(false);
    onChange();
  }

  return (
    <fieldset disabled={pending} className="grid min-w-0 gap-4 lg:grid-cols-2">
      <div className="min-w-0">
        <span id="bank-label">Bank</span>
        <Popover.Root open={open} onOpenChange={next => { setOpen(next); setQuery(""); }}>
          <Popover.Trigger type="button" aria-labelledby="bank-label bank-choice"
            className={input + " flex cursor-pointer items-center gap-3 text-left focus-visible:ring-2 focus-visible:ring-blue-600"}>
            <Landmark size={18} className="shrink-0 text-slate-500" />
            <span id="bank-choice" className="flex-1 truncate">{other ? "Bank lainnya" : bank || "Pilih bank"}</span>
            {selected && <span className="text-xs text-slate-500">{selected[1]}</span>}
            <ChevronDown size={16} className="text-slate-500" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content aria-label="Pilih bank" align="start" sideOffset={6} collisionPadding={12}
              className="z-50 flex max-h-[var(--radix-popover-content-available-height)] w-[var(--radix-popover-trigger-width)] flex-col rounded-2xl border border-slate-200 bg-white p-2 text-sm text-slate-900 shadow-xl">
              <label className="flex shrink-0 items-center gap-2 rounded-xl bg-slate-50 px-3 focus-within:ring-2 focus-within:ring-blue-600">
                <Search size={16} className="text-slate-500" />
                <input aria-label="Cari nama atau kode bank" placeholder="Cari nama atau kode bank" value={query}
                  onChange={event => setQuery(event.target.value)} className="h-11 w-full min-w-0 outline-none"
                  onKeyDown={event => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      const match = results.length === 1 ? results[0] : /^\d+$/.test(query.trim()) ? null : findBank(query);
                      if (match) choose(match[0]);
                    }
                  }} />
              </label>
              <div key={query} className="mt-2 max-h-56 overflow-y-auto overscroll-contain">
                {results.map(([name, code]) => (
                  <button type="button" key={name} onClick={() => choose(name)} aria-pressed={bank === name}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-3 text-left hover:bg-slate-50 focus-visible:bg-blue-50 aria-pressed:bg-blue-50 aria-pressed:text-blue-700">
                    <span className="flex-1 font-semibold">{name}</span>
                    {bank === name && <Check size={16} />}
                    <span className="text-xs tabular-nums text-slate-500">{code}</span>
                  </button>
                ))}
                {!results.length && <p className="p-3 text-slate-500">Bank tidak ditemukan.</p>}
              </div>
              <button type="button" onClick={() => choose("")} className="shrink-0 cursor-pointer border-t border-slate-100 px-3 py-3 text-left font-semibold text-blue-700">Bank lainnya</button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        {other ? (
          <input className={input} name="bank" aria-label="Nama bank lainnya" placeholder="Ketik nama bank"
            defaultValue={!saved ? account?.bank : ""} maxLength={80} required />
        ) : (
          <input className="sr-only" tabIndex={-1} name="bank" aria-label="Bank pilihan" required value={bank}
            onChange={() => {}} onInvalid={event => { event.preventDefault(); setError(true); setOpen(true); setQuery(""); }} />
        )}
        {error && <p role="alert" className="mt-2 text-rose-700">Pilih bank terlebih dahulu.</p>}
      </div>
      <label>Nomor rekening
        <input className={input} name="number" defaultValue={account?.number ?? ""} inputMode="numeric"
          onChange={event => { event.target.value = event.target.value.replace(/\s/g, ""); }}
          placeholder="Masukkan nomor rekening" pattern="[0-9]{5,30}" maxLength={30} required />
      </label>
      <label className="lg:col-span-2">Nama pemilik rekening
        <input className={input} name="holder" defaultValue={account?.holder ?? ""} maxLength={120} required
          placeholder="Nama sesuai rekening bank" />
      </label>
    </fieldset>
  );
}
