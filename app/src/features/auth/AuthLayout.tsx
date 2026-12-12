import type { ReactNode, TouchEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";

/**
 * iPhone (app på hjemmeskærmen) giver nogle gange ikke et felt fokus ved tryk. Vi sætter selv fokus i det felt,
 * der blev trykket på (eller hvis label der blev trykket på) – inden for brugerens tryk, så tastaturet kommer frem.
 */
function focusTapped(e: TouchEvent) {
  const t = e.target as HTMLElement;
  if (t.closest("button, a")) return;
  const field = (t.closest("input, textarea, select") ?? t.closest("label")?.querySelector("input, textarea, select")) as HTMLInputElement | null;
  if (!field || document.activeElement === field) return;
  e.preventDefault();
  field.focus();
  try { const n = field.value.length; if (field.type !== "email") field.setSelectionRange(n, n); } catch { /* ikke alle felttyper */ }
}

/** Fælles ramme for login, totrinskode og "vælg adgangskode": logo og navn øverst, kort i midten, tryghed nederst. */
export function AuthLayout({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <div onTouchEnd={focusTapped} className="bb-auth pt-safe pb-safe relative flex min-h-dvh flex-col items-center justify-center overflow-x-clip px-4 py-10">
      <div className="bb-auth-glow" aria-hidden />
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
