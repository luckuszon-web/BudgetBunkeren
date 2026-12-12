import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

/**
 * Viser, at noget arbejder: titel, trin der krydses af undervejs (efter sekunder), tid gået og en bjælke.
 * `progress` (0–1) giver en rigtig bjælke; uden den glider en stribe hen over (ubestemt).
 */
export function BusyPanel({ title, steps = [], progress, note }: { title: string; steps?: readonly (readonly [number, string])[]; progress?: number; note?: string }) {
  const [t, setT] = useState(0);
  useEffect(() => { const start = Date.now(), id = setInterval(() => setT(Math.floor((Date.now() - start) / 1000)), 1000); return () => clearInterval(id); }, []);
  const cur = steps.reduce((k, [at], i) => (t >= at ? i : k), 0);
  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><Loader2 size={18} className="animate-spin" aria-hidden /></span>
        <p className="min-w-0 flex-1 text-sm font-semibold">{title}</p>
        <span className="text-xs text-muted-foreground num" aria-label={`${t} sekunder`}>{t < 60 ? `${t} s` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`}</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        {progress == null ? <div className="bb-indeterminate h-full w-2/5 rounded-full bg-primary" />
          : <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(4, Math.min(100, progress * 100))}%` }} />}
      </div>
      {!!steps.length && (
        <ol className="mt-3 grid gap-1.5 text-sm">
          {steps.map(([, label], i) => (
            <li key={label} className={`flex items-center gap-2 ${i < cur ? "text-muted-foreground" : i === cur ? "font-medium text-foreground" : "text-muted-foreground/60"}`}>
              {i < cur ? <Check size={14} className="text-success" aria-hidden /> : i === cur ? <span className="bb-shimmer size-2 rounded-full bg-primary" aria-hidden /> : <span className="size-2 rounded-full bg-muted-foreground/30" aria-hidden />}
              {label}
            </li>
          ))}
        </ol>
      )}
      {note && <p className="mt-3 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
