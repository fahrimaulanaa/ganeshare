import "@fontsource-variable/plus-jakarta-sans";
import gemini from "@lobehub/icons-static-svg/icons/gemini-color.svg";
import claude from "@lobehub/icons-static-svg/icons/claude-color.svg";
import chatgpt from "@lobehub/icons-static-svg/icons/openai.svg";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import LoginLink from "./login-link";

const logos = [
  { name: "Gemini", icon: gemini, position: "left-[12%] top-[6%] -rotate-12 md:left-[9%] md:top-[17%]" },
  { name: "Claude", icon: claude, position: "right-[10%] top-[12%] rotate-12 md:right-[7%] md:top-[26%]" },
  { name: "ChatGPT", icon: chatgpt, position: "bottom-[5%] left-[24%] -rotate-6 md:bottom-[12%] md:left-[17%]" },
];

export default function Home() {
  return (
    <main
      className="grid min-h-dvh place-items-center overflow-clip text-center"
      style={{
        fontFamily: '"Plus Jakarta Sans Variable", sans-serif',
        background: `
          radial-gradient(ellipse at 10% 20%, #d4efff, transparent 44%),
          radial-gradient(ellipse at 94% 37%, #e7e3ff, transparent 42%),
          radial-gradient(ellipse at 25% 100%, #fff0e2, transparent 40%),
          linear-gradient(#f7fbff, #fff 53%, #faf4ff)`,
      }}
    >
      <div className="relative grid min-h-[clamp(620px,100dvh,920px)] w-full max-w-[1440px] place-items-center">
        {logos.map(({ name, icon, position }) => (
          <div key={name} data-flight={name} className={`absolute grid size-[clamp(64px,7.6vw,110px)] place-items-center rounded-[28%] border border-white bg-white/90 shadow-[0_18px_38px_-12px_#37477938,0_4px_8px_#3747790a] ${position}`}>
            <Image src={icon} alt={name} width={72} height={72} className="size-[62%]" />
          </div>
        ))}
        <div>
          <p className="mb-6 text-2xl font-extrabold tracking-[-0.055em] sm:text-3xl">
            Gane<span className="text-primary">share</span>
          </p>
          <h1 className="text-[clamp(2rem,9vw,5.75rem)] leading-[1.13] font-extrabold tracking-[-0.065em] md:text-[min(6.5vw,5.75rem)]">
            Sharing AI tanpa<br />
            <span className="relative bg-linear-to-r from-sky-500 via-blue-600 to-indigo-600 bg-clip-text pb-[0.1em] text-transparent">
              takut kena scam
              <svg aria-hidden="true" viewBox="0 0 180 16" className="absolute right-0 bottom-[-0.11em] w-[32%] fill-sky-400">
                <path d="M2 12Q76 -8 177 8Q181 10 177 12Q91 4 4 16Q0 16 2 12Z" />
              </svg>
            </span>
          </h1>
          <LoginLink>
            Masuk <ArrowRight size={19} aria-hidden />
          </LoginLink>
        </div>
      </div>
    </main>
  );
}
