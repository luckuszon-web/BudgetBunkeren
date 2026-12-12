import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import type { Mark, MarkKind } from "@/features/stock-marks";
import { MarkButtons } from "../MarkButtons";
import { Card } from "@/components/ui/Card";
import { fmtPct, fmtPrice, toneOf } from "@/features/stock-view";
import type { StockChart } from "@/services/stocks-repository";

/** Toppen af analysen: kurs, dagens udvikling og markering (Ejer/Watchlist/Stjerne). */
export function AnalysisHero({ chart, date, mark, canFollow, busy, onMark }: { chart: StockChart; date: string; mark: Mark; canFollow: boolean; busy: boolean; onMark: (k: MarkKind, on: boolean) => void }) {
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
        <div className="flex w-full items-center gap-1.5">
          <MarkButtons mark={mark} busy={busy} onSet={onMark} className="flex-1" />
          {(mark.watch || mark.owned) && <Link to="/aktier/watchlist" aria-label="Mine aktier og alarmer" className="grid size-10 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground hover:text-foreground"><Bell size={16} /></Link>}
        </div>
      )}
      <span className="sr-only"><span className={toneOf(ch)} /></span>
    </Card>
  );
}
