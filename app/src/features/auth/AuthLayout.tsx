import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";

/** Fælles ramme for login, totrinskode og "vælg adgangskode": logo og navn øverst, kort i midten, tryghed nederst. */
export function AuthLayout({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <div className="bb-auth pt-safe pb-safe relative flex min-h-dvh flex-col items-center justify-center overflow-x-clip px-4 py-10">
      <div className="bb-auth-glow" aria-hidden>
        {/* Diskret graflinje bag boksen */}
        <svg className="absolute inset-x-0 top-[58%] h-48 w-full opacity-60" viewBox="0 0 400 100" preserveAspectRatio="none">
          <defs><linearGradient id="bb-auth-line" x1="0" x2="1"><stop offset="0" stopColor="currentColor" stopOpacity="0" /><stop offset="0.5" stopColor="currentColor" stopOpacity="0.35" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
          <path className="text-primary" style={{ stroke: "url(#bb-auth-line)" }} fill="none" strokeWidth="1.5" vectorEffect="non-scaling-stroke"
            d="M0 80 C30 78 45 60 70 64 S110 82 135 66 S175 30 200 42 S240 70 265 50 S305 18 330 26 S375 40 400 12" />
        </svg>
        <div className="absolute inset-0 opacity-[0.05] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      </div>
      <div className="relative z-[1] mb-6 flex flex-col items-center text-center">
        <span className="mb-4 block rounded-[16px] shadow-[0_8px_28px_-4px_color-mix(in_oklch,var(--color-primary)_55%,transparent)]"><BrandMark size={64} className="block" decorative /></span>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em]">BudgetBunkeren</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {/* Ingen animation/backdrop-filter her: på iPhone (hjemmeskærm) kunne felterne så ikke trykkes på */}
      <div className="relative z-[1] w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl">{children}</div>
      <footer className="relative z-[1] mt-6 flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-primary" /> Krypteret forbindelse · data opbevares i EU</p>
        <p><a href="../privatliv.html" className="underline-offset-2 hover:underline">Privatliv</a> · <a href="../vilkaar.html" className="underline-offset-2 hover:underline">Vilkår</a></p>
      </footer>
    </div>
  );
}
