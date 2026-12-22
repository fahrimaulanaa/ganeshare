import Brand from "@/components/shared/brand";
import "@fontsource-variable/plus-jakarta-sans";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main
      className="grid min-h-dvh place-items-center px-4 py-8"
      style={{
        fontFamily: '"Plus Jakarta Sans Variable", sans-serif',
        background: `
          radial-gradient(ellipse at 5% 18%, #c4ecff, transparent 37%),
          radial-gradient(ellipse at 95% 23%, #dedaff, transparent 39%),
          radial-gradient(ellipse at 6% 72%, #fff1cf, transparent 32%),
          radial-gradient(ellipse at 96% 77%, #fbdaef, transparent 36%),
          linear-gradient(#f7fcff, #edf2ff 42%, #fcf2fa)`,
      }}
    >
      <section className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:slide-in-from-bottom-4 motion-safe:duration-400 motion-safe:ease-out w-full max-w-[460px] rounded-[32px] bg-white px-6 py-9 shadow-[0_18px_50px_-16px_#29335538,0_4px_12px_#2933550d] sm:p-11">
        <Brand />
        {children}
      </section>
    </main>
  );
}
