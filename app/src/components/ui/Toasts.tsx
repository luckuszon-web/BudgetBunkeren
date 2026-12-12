import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { useFinance } from "@/features/finance-store";

/** Beskeder fra storen (fx "ændringen er fortrudt"). Står over bundmenuen på mobil. */
export function Toasts() {
  const { state, actions } = useFinance();
  if (!state.toasts.length) return null;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
      {state.toasts.map((t) => {
        const Icon = t.tone === "error" ? TriangleAlert : t.tone === "success" ? CheckCircle2 : Info;
        const color = t.tone === "error" ? "text-destructive" : t.tone === "success" ? "text-success" : "text-primary";
        return (
          <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className="bb-toast pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-2xl border border-border bg-popover/95 px-3.5 py-3 text-sm shadow-[0_16px_40px_-12px_oklch(0_0_0/0.45)] backdrop-blur-md">
            <Icon size={18} className={`mt-0.5 shrink-0 ${color}`} />
            <span className="flex-1">{t.text}</span>
            {t.action && <button type="button" onClick={() => { t.action!.run(); actions.dismissToast(t.id); }} className="shrink-0 font-semibold text-primary">{t.action.label}</button>}
            <button type="button" aria-label="Luk besked" onClick={() => actions.dismissToast(t.id)} className="text-muted-foreground"><X size={16} /></button>
          </div>
        );
      })}
    </div>
  );
}
