/**
 * Score på oversigten over aktier: samlet score fra en gemt fuld analyse, ellers appens tekniske score (beregnes lokalt).
 * Rangering: aktier med samlet score først (højest øverst), derefter resten efter teknisk score. Rene funktioner; testes i stock-ranking.test.ts.
 */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import { areaScores, totalScore } from "./stock-score";
import { technicalAnalysis } from "./stock-technical";
import type { StockView } from "./stock-view";

export interface ListScore { value: number; kind: "samlet" | "teknisk"; date?: string; recommendation?: string }

export function listScores(views: Iterable<StockView>, saved: readonly SavedAnalysis[]): Map<string, ListScore> {
  const bySym = new Map(saved.map((a) => [a.symbol, a])), out = new Map<string, ListScore>();
  for (const v of views) {
    const a = bySym.get(v.chart.symbol);
    out.set(v.chart.symbol, a
      ? { value: totalScore(areaScores(a.technical, a.ai)), kind: "samlet", date: a.date, recommendation: a.ai.recommendation }
      : { value: technicalAnalysis(v.chart).score, kind: "teknisk" });
  }
  return out;
}

/** Højeste score øverst – samlede scorer før tekniske, da de bygger på mere end kursen. */
export function rankByScore<T extends { chart: { symbol: string } }>(list: readonly T[], scores: Map<string, ListScore>): T[] {
  const key = (v: T) => { const s = scores.get(v.chart.symbol); return s ? (s.kind === "samlet" ? 1000 : 0) + s.value : -1; };
  return [...list].sort((a, b) => key(b) - key(a));
}
