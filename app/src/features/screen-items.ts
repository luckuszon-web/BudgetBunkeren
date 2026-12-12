/**
 * "Find aktier": fælles form for resultater fra nattens scanning (stock_scan) og fra appens egen scanning (kurser hentet nu).
 * Gemte fulde analyser giver samlet score. Rene funktioner; testes i stock-screener.test.ts.
 */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import type { ScanRow } from "@/services/stock-scan-repository";
import type { StockChart } from "@/services/stocks-repository";
import { volumeRatio } from "./stock-technical";
import { screenRows } from "./stock-screener";
import type { ListScore } from "./stock-ranking";
import { areaScores, totalScore } from "./stock-score";

export interface ScreenItem {
  symbol: string; name: string; currency: string; exchange: string; price: number; change1d: number | null; change1y: number | null;
  score: ListScore; trend: "op" | "ned" | "blandet"; volRatio: number | null; bar: string | null; chart?: StockChart;
}
const samlet = (saved: readonly SavedAnalysis[]) => new Map(saved.map((a) => [a.symbol, { value: totalScore(areaScores(a.technical, a.ai)), kind: "samlet" as const, date: a.date, recommendation: a.ai.recommendation }]));

export function itemsFromCharts(charts: readonly StockChart[], saved: readonly SavedAnalysis[]): ScreenItem[] {
  return screenRows(charts, saved, { limit: 99999 }).map((r) => ({
    symbol: r.view.chart.symbol, name: r.view.chart.name, currency: r.view.chart.currency, exchange: r.view.chart.exchange, price: r.view.stats.price,
    change1d: r.view.stats.change1d, change1y: r.view.stats.change1y, score: r.score, trend: r.trend, volRatio: volumeRatio(r.view.chart.v), bar: r.view.chart.d[r.view.chart.d.length - 1] ?? null, chart: r.view.chart,
  }));
}
export function itemsFromScan(rows: readonly ScanRow[], saved: readonly SavedAnalysis[]): ScreenItem[] {
  const s = samlet(saved);
  return rows.filter((r) => r.price != null).map((r) => ({
    symbol: r.symbol, name: r.name || r.symbol, currency: r.currency, exchange: r.exchange, price: r.price!, change1d: r.change1d, change1y: r.change1y,
    score: s.get(r.symbol) ?? { value: r.score, kind: "teknisk" }, trend: r.trend, volRatio: r.vol_ratio, bar: r.bar,
  }));
}
/** Højeste score øverst (samlede før tekniske); ved samme symbol vinder den med kurser hentet nu. */
export function rankItems(lists: readonly (readonly ScreenItem[])[]): ScreenItem[] {
  const m = new Map<string, ScreenItem>();
  for (const l of lists) for (const it of l) { const o = m.get(it.symbol); if (!o || (it.chart && !o.chart)) m.set(it.symbol, it); }
  const key = (x: ScreenItem) => (x.score.kind === "samlet" ? 1000 : 0) + x.score.value;
  return [...m.values()].sort((a, b) => key(b) - key(a));
}
/** Hvilke af de ønskede symboler nattens scanning ikke dækker (mangler eller er over 5 dage gamle). */
export function notCovered(want: readonly string[], rows: readonly ScanRow[] | null, today: string): string[] {
  const fresh = new Set((rows ?? []).filter((r) => r.bar && (Date.parse(today) - Date.parse(r.bar)) / 864e5 <= 5).map((r) => r.symbol));
  return want.filter((s) => !fresh.has(s));
}
