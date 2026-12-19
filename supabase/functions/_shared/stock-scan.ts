// Natlig scanning af "Find aktier" – rene funktioner (testes i app/src/__tests__/stock-scan.test.ts).
// Serveren gemmer de seneste ~320 handelsdage pr. aktie (stock_scan.hist) og henter derefter kun den seneste måned,
// som lægges oven i. Indikatorerne beregnes af serveren én gang pr. aktie pr. dag.
import { technicalAnalysis, volumeRatio } from "./indicators.ts";
import { CRYPTO, DK_C25, DK_MID, EUROPA, NORDEN, SP500, USA_LARGE } from "./stock-lists.ts";
import type { Chart } from "./yahoo.ts";

export const KEEP_BARS = 320;
export interface Hist { d: string[]; c: number[]; v?: number[] }

/** Alle aktier i den natlige scanning med deres region (første forekomst vinder). */
export function scanUniverse(): { symbol: string; region: string }[] {
  const out = new Map<string, string>();
  for (const [region, list] of [["dk", DK_C25], ["dk_mid", DK_MID], ["norden", NORDEN], ["europa", EUROPA], ["usa", USA_LARGE], ["sp500", SP500], ["krypto", CRYPTO]] as const)
    for (const s of list) if (!out.has(s)) out.set(s, region);
  return [...out].map(([symbol, region]) => ({ symbol, region }));
}

/** Gemt historik + nye dage (nye tal vinder ved samme dato); kun de seneste KEEP_BARS. */
export function mergeHistory(old: Hist | null | undefined, fresh: Pick<Chart, "d" | "c" | "v">): Hist {
  const m = new Map<string, [number, number]>();
  old?.d.forEach((d, i) => m.set(d, [old.c[i]!, old.v?.[i] ?? 0]));
  fresh.d.forEach((d, i) => m.set(d, [fresh.c[i]!, fresh.v?.[i] ?? m.get(d)?.[1] ?? 0]));
  const days = [...m.keys()].sort().slice(-KEEP_BARS);
  const v = days.map((d) => m.get(d)![1]);
  return { d: days, c: days.map((d) => m.get(d)![0]), ...(v.some((x) => x > 0) ? { v } : {}) };
}

/** Skal hele historikken hentes (2 år), eller er den seneste måned nok? */
export const needsFull = (h: Hist | null | undefined, today: string) =>
  !h || h.d.length < 250 || (Date.parse(today) - Date.parse(h.d[h.d.length - 1]! + "T00:00:00Z")) / 864e5 > 20;

const pct = (a: number | undefined, b: number | undefined) => (a && b ? Math.round((a / b - 1) * 10000) / 10000 : null);
/** Det, appen viser i Find aktier – uden historikken. */
export function scanSummary(h: Hist, price: number) {
  const c = h.c, n = c.length, t = technicalAnalysis({ c, d: h.d, price: c[n - 1]! }), high = Math.max(...c.slice(-252));
  return {
    price: c[n - 1] ?? price, bar: h.d[n - 1] ?? null, change1d: pct(c[n - 1], c[n - 2]), change1m: pct(c[n - 1], c[n - 22]), change1y: n > 251 ? pct(c[n - 1], c[n - 252]) : null,
    from_high: pct(c[n - 1], high), rsi: t.values.rsi, score: t.score, trend: t.trend, vol_ratio: volumeRatio(h.v),
  };
}
