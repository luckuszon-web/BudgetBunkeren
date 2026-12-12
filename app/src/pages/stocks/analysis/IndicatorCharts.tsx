import { useMemo } from "react";
import { AxisChart } from "@/components/charts/AxisChart";
import { fmtPrice, monthTicks } from "@/features/stock-view";
import { bollingerSeries, emaSeries, macdSeries, rsiSeries, smaSeries } from "@/features/stock-technical";
import type { StockChart } from "@/services/stocks-repository";

/** Kurs med SMA 50/200, EMA 20 og Bollinger Bands (1 år) + RSI og MACD (6 mdr.). */
export function IndicatorCharts({ chart }: { chart: StockChart }) {
  const s = useMemo(() => {
    const c = chart.c, bb = bollingerSeries(c), m = macdSeries(c);
    return { s50: smaSeries(c, 50), s200: smaSeries(c, 200), e20: emaSeries(c, 20), up: bb.upper, lo: bb.lower, rsi: rsiSeries(c), macd: m.macd, sig: m.signal };
  }, [chart]);
  const n = chart.c.length, y = Math.max(0, n - 252), h = Math.max(0, n - 126), cut = <T,>(a: T[], from: number) => a.slice(from);
  const dY = cut(chart.d, y), dH = cut(chart.d, h);
  const f2 = (v: number) => v.toLocaleString("da-DK", { maximumFractionDigits: 2 });
  return (
    <div className="space-y-4">
      <figure>
        <figcaption className="mb-1 text-xs font-medium text-muted-foreground">Kurs, glidende gennemsnit og Bollinger Bands – 1 år</figcaption>
        <AxisChart labels={dY} ticks={monthTicks(dY)} height={200} fmt={(v) => fmtPrice(v)} series={[
          { name: "Kurs", color: "var(--color-chart-1)", values: cut(chart.c, y) },
          { name: "EMA 20", color: "var(--color-chart-4)", values: cut(s.e20, y) },
          { name: "SMA 50", color: "var(--color-chart-2)", values: cut(s.s50, y) },
          { name: "SMA 200", color: "var(--color-chart-3)", values: cut(s.s200, y) },
          { name: "Bollinger øvre", color: "var(--color-muted-foreground)", values: cut(s.up, y) },
          { name: "Bollinger nedre", color: "var(--color-muted-foreground)", values: cut(s.lo, y) },
        ]} />
      </figure>
      <figure>
        <figcaption className="mb-1 text-xs font-medium text-muted-foreground">RSI 14 – over 70 overkøbt, under 30 oversolgt (6 mdr.)</figcaption>
        <AxisChart labels={dH} ticks={monthTicks(dH, 1)} height={120} fmt={(v) => String(Math.round(v))} series={[
          { name: "RSI", color: "var(--color-chart-1)", values: cut(s.rsi, h) },
          { name: "70", color: "var(--color-destructive)", values: dH.map(() => 70) },
          { name: "30", color: "var(--color-success)", values: dH.map(() => 30) },
        ]} />
      </figure>
      <figure>
        <figcaption className="mb-1 text-xs font-medium text-muted-foreground">MACD og signallinje (6 mdr.)</figcaption>
        <AxisChart labels={dH} ticks={monthTicks(dH, 1)} height={120} fmt={f2} series={[
          { name: "MACD", color: "var(--color-chart-1)", values: cut(s.macd, h) },
          { name: "Signal", color: "var(--color-chart-3)", values: cut(s.sig, h) },
          { name: "Nul", color: "var(--color-muted-foreground)", values: dH.map(() => 0) },
        ]} />
      </figure>
    </div>
  );
}
