"use client";

import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

const field = "mt-2 flex h-14 items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-5 text-slate-500 focus-within:border-blue-500 focus-within:ring-3 focus-within:ring-blue-100";
const input = "min-w-0 flex-1 text-base text-slate-900 outline-none placeholder:text-slate-400 sm:text-[15px]";

export function EmailField({ label = "Email" }) {
  const [email, setEmail] = useState("");
  return (
    <>
      <label htmlFor="email" className="font-semibold">{label}</label>
      <div className={field}>
        <Mail size={19} aria-hidden />
        <input id="email" name="email" type="email" autoComplete="username"
          required placeholder="nama@mahasiswa.itb.ac.id" className={input}
          value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
    </>
  );
}

export function PasswordField({
  name = "password",
  label = "Password",
  placeholder = "Masukkan password",
  autoComplete = "current-password",
}) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label htmlFor={name} className="mt-5 block font-semibold">{label}</label>
      <div className={field}>
        <LockKeyhole size={19} aria-hidden />
        <input id={name} name={name} type={visible ? "text" : "password"}
          autoComplete={autoComplete} required placeholder={placeholder} className={input} />
        <button type="button" className="-mr-3 cursor-pointer rounded-full p-3 hover:text-slate-900"
          aria-label={(visible ? "Sembunyikan " : "Tampilkan ") + label.toLowerCase()}
          onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </>
  );
}
