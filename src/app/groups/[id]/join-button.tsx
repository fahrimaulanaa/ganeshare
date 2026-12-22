"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { joinGroup } from "./actions";

export default function JoinButton({ id, price, provider }: { id: string; price: number; provider: string }) {
  const router = useRouter();
  const [message, action, pending] = useActionState(joinGroup.bind(null, id, price, provider), "");
  return (
    <form action={action}>
      <button className="w-full cursor-pointer rounded-full bg-slate-900 py-4 font-bold text-white hover:bg-blue-700 disabled:opacity-60" disabled={pending}>
        {pending ? "Memesan slot…" : "Gabung"}
      </button>
      {message && <div role="alert" className="mt-4 text-sm text-red-700">
        {message} <button className="cursor-pointer font-bold underline" type="button" onClick={() => router.refresh()}>Muat ulang</button>
      </div>}
    </form>
  );
}
