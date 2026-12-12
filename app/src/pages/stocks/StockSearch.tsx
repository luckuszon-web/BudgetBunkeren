import { useState } from "react";
import { Bell, Briefcase, ChevronRight, Loader2, Search, Star } from "lucide-react";
import type { Mark, MarkKind } from "@/features/stock-marks";
import { Skeleton } from "@/components/ui/Skeleton";
import { useServices } from "@/features/services-context";
import type { StockHit } from "@/services/stocks-repository";

const MARKS: [MarkKind, string, typeof Star][] = [["owned", "Ejer", Briefcase], ["watch", "Watchlist", Bell], ["star", "Stjerne", Star]];

/** Søg efter en aktie eller fond: tryk på rækken = graf og info, de tre knapper = Ejer · Watchlist · Stjerne. */
export function StockSearch({ markOf, onMark, onOpen }: { markOf: (symbol: string) => Mark; onMark: (h: StockHit, k: MarkKind, on: boolean) => void; onOpen: (h: StockHit) => void }) {
  const { stocks } = useServices();
  const [q, setQ] = useState(""), [hits, setHits] = useState<StockHit[] | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { setHits(await stocks.search(q)); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <div className="px-4 py-3">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(); }} aria-busy={busy}>
        <label className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Søg fx Vestas, Apple eller en fond" aria-label="Søg efter aktie"
            className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/25" />
        </label>
        <button type="submit" disabled={busy || q.trim().length < 2} aria-label="Søg"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium transition-colors ${busy ? "cursor-progress bg-primary/80 text-primary-foreground" : "bg-primary text-primary-foreground disabled:opacity-40"}`}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Search size={16} aria-hidden />}<span aria-hidden>{busy ? "Søger" : "Søg"}</span>
        </button>
      </form>
      {busy && (
        <div role="status" className="mt-3 grid gap-2">
          <span className="sr-only">Søger efter "{q}" …</span>
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {!busy && hits && !hits.length && <p className="mt-2 text-sm text-muted-foreground">Ingen resultater.</p>}
      {!busy && !!hits?.length && (
        <ul className="mt-2 divide-y divide-border">
          {hits.map((h) => (
            <li key={h.symbol} className="flex items-center gap-1 py-1.5 text-sm">
              <button type="button" onClick={() => onOpen(h)} aria-label={`Vis ${h.name}`} className="flex min-w-0 flex-1 items-center gap-1 rounded-lg py-1 pr-1 text-left hover:bg-accent/40">
                <span className="min-w-0 flex-1"><span className="block truncate">{h.name}</span><span className="block truncate text-xs text-muted-foreground">{h.symbol} · {h.exchange}</span></span>
                <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
              </button>
              {MARKS.map(([k, label, Icon]) => { const on = markOf(h.symbol)[k]; return (
                <button key={k} type="button" aria-pressed={on} aria-label={`${label}: ${h.name}`} title={label} onClick={() => onMark(h, k, !on)}
                  className={`grid size-9 shrink-0 place-items-center rounded-lg border transition-colors ${on ? (k === "star" ? "border-warning/50 bg-warning/15" : "border-primary/50 bg-primary/15") : "border-border text-muted-foreground hover:text-foreground"}`}>
                  <Icon size={15} aria-hidden className={on ? (k === "star" ? "fill-current text-warning" : "text-primary") : ""} />
                </button>
              ); })}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
