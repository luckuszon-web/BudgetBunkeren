import { Card } from "@/components/ui/Card";
import type { AreaScore } from "@/features/stock-score";
import { stockStats } from "@/features/stock-signals";
import { fmtPct, toneOf } from "@/features/stock-view";
import type { StockChart } from "@/services/stocks-repository";

/** 4. Marked og trends: indeks + AI'ens vurdering af medvind/modvind (renter, inflation, branche). */
export function MarketPanel({ indexes, area }: { indexes: StockChart[]; area?: AreaScore }) {
  return (
    <Card title="4. Marked og trends" action={area?.score != null ? <span className="text-sm font-semibold num">{area.score}/100</span> : undefined}>
      <dl className="grid grid-cols-2 gap-2">
        {indexes.map((c) => { const s = stockStats(c); return (
          <div key={c.symbol} className="rounded-xl bg-muted/50 px-3 py-2">
            <dt className="text-xs text-muted-foreground">{c.symbol === "^OMXC25" ? "Danmark (C25)" : c.symbol === "^GSPC" ? "USA (S&P 500)" : c.name}</dt>
            <dd className="text-sm num">1 md. <span className={toneOf(s.change1m)}>{fmtPct(s.change1m)}</span> · 1 år <span className={toneOf(s.change1y)}>{fmtPct(s.change1y)}</span></dd>
          </div>
        ); })}
      </dl>
      <p className="mt-3 text-sm">{area?.text || "Renter, inflation, vækst og branchen vurderes i den samlede vurdering nedenfor."}</p>
    </Card>
  );
}
