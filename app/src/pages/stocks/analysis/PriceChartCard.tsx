import { useMemo, useState } from "react";
import { AxisChart } from "@/components/charts/AxisChart";
import { Card } from "@/components/ui/Card";
import { fmtPct, fmtPrice, monthTicks, toneOf } from "@/features/stock-view";
import type { PriceHistory } from "@/services/schemas-stocks";
import type { StockChart } from "@/services/stocks-repository";

const RANGES = [["1M", 21], ["3M", 63], ["6M", 126], ["1Å", 252], ["2Å", 504], ["5Å", 5], ["10Å", 10]] as const;
type Range = (typeof RANGES)[number][0];
const KEY = "bb-analysis-range";

/** Kursgraf på analysens Overblik: dagskurser op til 2 år (med 200-dages snit), ugekurser for 5 og 10 år. */
export function PriceChartCard({ chart, history }: { chart: StockChart; history: PriceHistory | null }) {
  const [range, setRangeState] = useState<Range>(() => { try { return (RANGES.find(([k]) => k === localStorage.getItem(KEY))?.[0]) ?? "1Å"; } catch { return "1Å"; } });
  const setRange = (r: Range) => { setRangeState(r); try { localStorage.setItem(KEY, r); } catch { /* ok */ } };
  const long = range === "5Å" || range === "10Å";
  const data = useMemo(() => {
    if (long && history) {
      const years = range === "5Å" ? 5 : 10, cut = new Date(Date.parse(history.d[history.d.length - 1]!) - years * 365.25 * 864e5).toISOString().slice(0, 10);
      const from = Math.max(0, history.d.findIndex((d) => d >= cut));
      const dates = history.d.slice(from), closes = history.c.slice(from);
      const ticks = dates.flatMap((d, i) => (i > 0 && d.slice(0, 4) !== dates[i - 1]!.slice(0, 4) && (years === 5 || +d.slice(0, 4) % 2 === 0) ? [{ i, label: d.slice(0, 4) }] : []));
      return { dates, closes, ma: null, ticks };
    }
    const n = Math.min(RANGES.find(([k]) => k === range)![1] as number, chart.c.length), from = chart.c.length - n;
    const dates = chart.d.slice(from), closes = chart.c.slice(from);
    const ma = n >= 126 ? closes.map((_, k) => { const i = from + k; return i >= 199 ? chart.c.slice(i - 199, i + 1).reduce((a, b) => a + b, 0) / 200 : null; }) : null;
    return { dates, closes, ma, ticks: monthTicks(dates, n <= 63 ? 1 : n <= 252 ? 3 : 6) };
  }, [chart, history, range, long]);
  const first = data.closes[0], last = data.closes[data.closes.length - 1], change = first && last ? last / first - 1 : null;
  return (
    <Card>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Kursudvikling</h2>
        <span className={`text-sm font-semibold num ${toneOf(change)}`}>{fmtPct(change)} <span className="text-xs font-normal text-muted-foreground">({range})</span></span>
      </div>
      <div role="radiogroup" aria-label="Periode" className="mb-3 flex gap-1 rounded-xl bg-muted p-1 text-xs">
        {RANGES.map(([k]) => { const off = (k === "5Å" || k === "10Å") && !history; return (
          <button key={k} type="button" role="radio" aria-checked={range === k} disabled={off} onClick={() => setRange(k)}
            className={`flex-1 rounded-lg px-1 py-1.5 font-medium disabled:opacity-40 ${range === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{k}</button>
        ); })}
      </div>
      {data.closes.length > 1 ? (
        <AxisChart labels={data.dates} ticks={data.ticks} height={200} fmt={(x) => fmtPrice(x)}
          series={[{ name: "Kurs", color: "var(--color-chart-1)", values: data.closes }, ...(data.ma ? [{ name: "200-dages snit", color: "var(--color-chart-3)", values: data.ma }] : [])]} />
      ) : <p className="text-sm text-muted-foreground">For få kurser til en graf.</p>}
      {long && <p className="mt-2 text-xs text-muted-foreground">Ugekurser.</p>}
    </Card>
  );
}
