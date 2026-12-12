import { useState } from "react";
import { Plus, Search } from "lucide-react";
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
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Søg fx Vestas, Apple eller en fond" aria-label="Søg efter aktie"
          className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary" />
        <button type="submit" disabled={busy || q.trim().length < 2} aria-label="Søg" className="grid size-10 place-items-center rounded-xl border border-border disabled:opacity-40"><Search size={16} /></button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {hits && !hits.length && <p className="mt-2 text-sm text-muted-foreground">Ingen resultater.</p>}
      {!!hits?.length && (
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
