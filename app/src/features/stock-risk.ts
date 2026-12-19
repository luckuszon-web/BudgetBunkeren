/**
 * Risiko og langsigtet afkast for én aktie ud fra kurshistorikken: udsving (volatilitet), største fald, beta og
 * relativ styrke mod indekset samt årligt afkast over 3/5/10 år (ugekurser). Rene funktioner; testes i stock-deep.test.ts.
 */
import type { StockChart } from "@/services/stocks-repository";
import type { PriceHistory } from "@/services/schemas-stocks";

export interface RiskMetrics {
  /** Årlig volatilitet (standardafvigelse af dagsafkast × √252) over det seneste år. */
  vol1y: number | null;
  /** Største fald fra top til bund det seneste år og i hele historikken (negative tal). */
  maxDd1y: number | null; maxDdAll: number | null; ddYears: number | null;
  /** Hvor langt under toppen kursen er i dag (fra hele historikken). */
  fromTopAll: number | null;
  /** Beta mod indekset (dagsafkast, 1 år): 1 = svinger som markedet. */
  beta: number | null; index: string;
  /** Aktiens afkast minus indeksets (procentpoint) over 3, 6 og 12 måneder. */
  rel: { m3: number | null; m6: number | null; m12: number | null };
  /** Gennemsnitligt årligt afkast (kurs, uden udbytte). */
  cagr: { y3: number | null; y5: number | null; y10: number | null };
  /** Andel af de seneste 12 måneder (uger), hvor kursen steg. */
  upWeeks: number | null;
}

const rets = (c: readonly number[]) => c.slice(1).map((v, i) => v / c[i]! - 1);
const mean = (a: readonly number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const std = (a: readonly number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };

/** Største procentvise fald fra en top til en senere bund. */
export function maxDrawdown(c: readonly number[]): number | null {
  if (c.length < 2) return null;
  let top = c[0]!, worst = 0;
  for (const v of c) { top = Math.max(top, v); worst = Math.min(worst, v / top - 1); }
  return worst;
}

/** Kursen ca. n år før sidste dato i ugehistorikken (null hvis historikken er for kort). */
function yearsBack(h: PriceHistory, years: number): number | null {
  const last = new Date(h.d[h.d.length - 1]! + "T00:00:00Z"); last.setUTCFullYear(last.getUTCFullYear() - years);
  const target = last.toISOString().slice(0, 10);
  // Historikken starter typisk præcis 10 år tilbage – tillad op til en måneds forskel
  if (h.d[0]! > target) return Date.parse(h.d[0]!) - Date.parse(target) <= 31 * 864e5 ? h.c[0]! : null;
  let i = 0; while (i + 1 < h.d.length && h.d[i + 1]! <= target) i++;
  return h.c[i]!;
}

/** Indekset, aktien sammenlignes med: C25 for danske aktier, ellers S&P 500. */
export const benchmarkFor = (symbol: string) => (/\.CO$/i.test(symbol) ? "^OMXC25" : "^GSPC");
const INDEX_NAME: Record<string, string> = { "^OMXC25": "C25", "^GSPC": "S&P 500" };

export function riskMetrics(chart: Pick<StockChart, "symbol" | "d" | "c" | "price">, history: PriceHistory | null, indexes: readonly Pick<StockChart, "symbol" | "d" | "c">[]): RiskMetrics {
  const c = chart.c, year = c.slice(-253), r1 = rets(year);
  const ix = indexes.find((x) => x.symbol === benchmarkFor(chart.symbol)) ?? null;
  // Beta: kun dage, hvor både aktie og indeks har en kurs (børserne har forskellige helligdage)
  let beta: number | null = null;
  if (ix && ix.symbol !== chart.symbol) {
    const at = new Map(ix.d.map((d, i) => [d, ix.c[i]!])), xs: number[] = [], ys: number[] = [];
    const days = chart.d.slice(-253);
    for (let i = 1; i < days.length; i++) {
      const a0 = at.get(days[i - 1]!), a1 = at.get(days[i]!), s0 = year[i - 1], s1 = year[i];
      if (a0 && a1 && s0 && s1) { xs.push(a1 / a0 - 1); ys.push(s1 / s0 - 1); }
    }
    if (xs.length >= 120) {
      const mx = mean(xs), my = mean(ys);
      const cov = xs.reduce((s, x, i) => s + (x - mx) * (ys[i]! - my), 0), vx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
      beta = vx ? cov / vx : null;
    }
  }
  const change = (cs: readonly number[], n: number) => (cs.length > n ? cs[cs.length - 1]! / cs[cs.length - 1 - n]! - 1 : null);
  const rel = (n: number) => { const a = change(c, n), b = ix && ix.symbol !== chart.symbol ? change(ix.c, n) : null; return a == null || b == null ? null : a - b; };
  const h = history && history.c.length >= 10 ? history : null;
  const cagr = (y: number) => { const b = h ? yearsBack(h, y) : null; return b && h ? (h.c[h.c.length - 1]! / b) ** (1 / y) - 1 : null; };
  const wk = h ? rets(h.c.slice(-53)) : [];
  const span = h ? (Date.parse(h.d[h.d.length - 1]!) - Date.parse(h.d[0]!)) / (365.25 * 864e5) : null;
  return {
    vol1y: r1.length >= 60 ? std(r1) * Math.sqrt(252) : null,
    maxDd1y: maxDrawdown(year), maxDdAll: h ? maxDrawdown(h.c) : null, ddYears: span == null ? null : Math.round(span * 10) / 10,
    fromTopAll: h ? chart.price / Math.max(...h.c, chart.price) - 1 : null,
    beta, index: ix ? INDEX_NAME[ix.symbol] ?? ix.symbol : "",
    rel: { m3: rel(63), m6: rel(126), m12: rel(252) },
    cagr: { y3: cagr(3), y5: cagr(5), y10: cagr(10) },
    upWeeks: wk.length >= 20 ? wk.filter((x) => x > 0).length / wk.length : null,
  };
}
