"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const flights = [
  { name: "Gemini", x: "18vw", turn: 55 },
  { name: "Claude", x: "-24vw", turn: -65 },
  { name: "ChatGPT", x: "34vw", turn: 80 },
];

export default function LoginLink({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const link = useRef<HTMLAnchorElement>(null);
  const active = useRef<Animation[]>([]);

  useEffect(() => () => {
    for (const animation of active.current) animation.cancel();
    active.current = [];
  }, []);

  return (
    <Link
      ref={link}
      href="/login"
      className="mt-12 inline-flex items-center gap-3 rounded-full bg-slate-900 px-8 py-4 font-bold text-white shadow-lg transition-colors hover:bg-blue-700"
      onNavigate={(event) => {
        const content = link.current?.parentElement;
        if (!content || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        event.preventDefault();
        if (active.current.length) return;
        router.prefetch("/login");

        const animations = [content.animate([
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(.94) translateY(14px)" },
        ], { delay: 130, duration: 420, easing: "ease-in", fill: "forwards" })];

        flights.forEach(({ name, x, turn }, index) => {
          const tile = content.parentElement?.querySelector(`[data-flight="${name}"]`);
          if (!tile) return;
          animations.push(tile.animate([
            { transform: "translate(0,0)" },
            { transform: "translateY(14px) scale(.94)", offset: .23 },
            { transform: `translate(${x}, -12vh) rotate(${turn / 2}deg) scale(1.16)`, opacity: 1, offset: .65 },
            { transform: `translate(${x}, -110vh) rotate(${turn}deg) scale(.72)`, opacity: 0 },
          ], { duration: 570, delay: index * 55, easing: "cubic-bezier(.45,0,.72,1)", fill: "forwards" }));
        });

        active.current = animations;
        Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
          if (active.current === animations) router.push("/login");
        });
      }}
    >
      {children}
    </Link>
  );
}
