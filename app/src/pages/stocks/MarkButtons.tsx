import { Bell, Briefcase, Star } from "lucide-react";
import type { Mark, MarkKind } from "@/features/stock-marks";

const ITEMS: [MarkKind, string, typeof Star, string][] = [
  ["owned", "Ejer", Briefcase, "Ugentlig AI-rapport om ejede aktier"],
  ["watch", "Watchlist", Bell, "Kursalarmer"],
  ["star", "Stjerne", Star, "Prioriteret øverst i overblikket"],
];

/** Tre måder at markere en aktie: Ejer · Watchlist · Stjerne (Ejer og Watchlist udelukker hinanden). */
export function MarkButtons({ mark, busy = false, onSet, className = "" }: { mark: Mark; busy?: boolean; onSet: (k: MarkKind, on: boolean) => void; className?: string }) {
  return (
    <div role="group" aria-label="Markér aktien" className={`grid grid-cols-3 gap-1.5 ${className}`}>
      {ITEMS.map(([k, label, Icon, hint]) => {
        const on = mark[k];
        return (
          <button key={k} type="button" aria-pressed={on} title={hint} disabled={busy} onClick={() => onSet(k, !on)}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-medium transition-colors disabled:opacity-50 ${on
              ? k === "star" ? "border-warning/50 bg-warning/15 text-foreground" : "border-primary/50 bg-primary/15 text-foreground"
              : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>
            <Icon size={15} aria-hidden className={on ? (k === "star" ? "fill-current text-warning" : "text-primary") : ""} />{label}
          </button>
        );
      })}
    </div>
  );
}

/** Små ikoner i lister: kuffert = ejer, klokke = watchlist, stjerne = prioriteret. */
export function MarkIcons({ m }: { m: Mark | null | undefined }) {
  if (!m || (!m.owned && !m.watch && !m.star)) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1" aria-label={[m.owned && "Ejer", m.watch && "Watchlist", m.star && "Stjernemarkeret"].filter(Boolean).join(", ")}>
      {m.star && <Star size={12} className="fill-current text-warning" aria-hidden />}
      {m.owned && <Briefcase size={12} className="text-primary" aria-hidden />}
      {m.watch && <Bell size={12} className="text-muted-foreground" aria-hidden />}
    </span>
  );
}
