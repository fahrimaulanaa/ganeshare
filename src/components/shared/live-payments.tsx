"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function useVisiblePoll(run: () => Promise<void> | void, delay: number, paused = false) {
  const latest = useRef(run);
  const running = useRef(false);
  useEffect(() => { latest.current = run; }, [run]);
  useEffect(() => {
    if (paused) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    async function tick() {
      clearTimeout(timer);
      if (disposed || document.hidden || !navigator.onLine) return;
      if (!running.current) {
        running.current = true;
        try { await latest.current(); }
        catch { /* Keep the last successful view and retry on the next tick. */ }
        finally { running.current = false; }
      }
      if (!disposed && !document.hidden) timer = setTimeout(tick, delay);
    }
    timer = setTimeout(tick, delay);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, [delay, paused]);
}

export default function LivePayments({ id, proof = null, revision = null }: {
  id?: string; proof?: string | null; revision?: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  useVisiblePoll(async () => {
    if (id) {
      try {
        const reply = await fetch("/profile/payments/" + encodeURIComponent(id) + "/status", {
          cache: "no-store", signal: AbortSignal.timeout(10000)
        });
        if (reply.status === 401 || reply.status === 404) {
          start(() => router.refresh());
          return;
        }
        if (!reply.ok) throw new Error();
        const data = await reply.json();
        setFailed(false);
        if (data.status === "booked" && data.proof === proof && data.revision === revision) return;
      } catch {
        setFailed(true);
        return;
      }
    }
    start(() => router.refresh());
  }, id ? 4000 : 10000, pending);
  return id ? <p role="status" className="text-sm text-slate-600">
    {failed ? "Pembaruan tertunda. Kami akan mencoba lagi." : "Status pembayaran diperbarui otomatis."}
  </p> : null;
}
