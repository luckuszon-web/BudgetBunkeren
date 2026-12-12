import { Link } from "@tanstack/react-router";
import { Bell, Star } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { fmtPct, fmtPrice, toneOf } from "@/features/stock-view";
import type { StockChart } from "@/services/stocks-repository";

/** Toppen af analysen: kurs, dagens udvikling og Følg/Alarmer. */
export function AnalysisHero({ chart, date, watched, canFollow, busy, onFollow }: { chart: StockChart; date: string; watched: boolean; canFollow: boolean; busy: boolean; onFollow: () => void }) {
  const ch = chart.c.length > 1 ? chart.price / chart.c[chart.c.length - 2]! - 1 : null;
  return (
    <Card className="flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{chart.symbol} · {chart.exchange}</p>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-2">
          <span className="font-display text-2xl font-semibold num">{fmtPrice(chart.price, chart.currency)}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold num ${ch == null || Math.abs(ch) < 0.0005 ? "bg-muted text-muted-foreground" : ch > 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>{fmtPct(ch)}</span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">Lukkekurs pr. {date}</p>
      </div>
      {canFollow && (
        <div className="flex items-center gap-1.5">
          {watched && <Link to="/aktier/watchlist" aria-label="Alarmer" className="grid size-10 place-items-center rounded-xl border border-border text-muted-foreground hover:text-foreground"><Bell size={16} /></Link>}
          <button type="button" onClick={onFollow} disabled={busy} aria-pressed={watched}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors ${watched ? "border-warning/40 bg-warning/10" : "border-border hover:bg-accent"}`}>
            <Star size={16} className={watched ? "fill-current text-warning" : ""} aria-hidden />{watched ? "Følger" : "Følg"}
          </button>
        </div>
      )}
      <span className="sr-only"><span className={toneOf(ch)} /></span>
    </Card>
  );
}
