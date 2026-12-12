import { useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { useServices } from "@/features/services-context";
import type { StockHit } from "@/services/stocks-repository";

/** Søg efter en aktie eller fond og følg den. */
export function StockSearch({ onAdd, have }: { onAdd: (symbol: string) => void; have: readonly string[] }) {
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
            <li key={h.symbol} className="flex items-center gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1"><span className="block truncate">{h.name}</span><span className="block text-xs text-muted-foreground">{h.symbol} · {h.exchange}</span></span>
              <button type="button" disabled={have.includes(h.symbol)} onClick={() => onAdd(h.symbol)} aria-label={`Følg ${h.name}`}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-primary disabled:text-muted-foreground"><Plus size={14} />{have.includes(h.symbol) ? "Følger" : "Følg"}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
