/**
 * "Find bedste køb nu": scanner aktierne (nattens scanning eller appens egen), tager de stærkeste kandidater ud fra teknisk
 * score og trend, lader AI'en lave den fulde analyse på dem (friske analyser genbruges) og rangerer dem.
 * Resultatet er "det mest interessante lige nu" ud fra de samme regler som den fulde analyse – ikke en garanti.
 * Rene funktioner (pickCandidates, rankBuys) testes i best-buy.test.ts.
 */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import type { UiServices } from "./services-context";
import { loadStockItems } from "./advisor-stocks";
import type { ScreenItem } from "./screen-items";
import { areaScores, conflicts, totalScore } from "./stock-score";
import { runStockAnalysis } from "./stock-run-analysis";
import { isCrypto } from "../../../supabase/functions/_shared/yahoo.ts";

export const BEST_BUY = { candidates: 3, freshDays: 3, minScore: 60 } as const;
const BUY = ["Stærkt køb", "Køb"];
const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 864e5;
const techOf = (it: ScreenItem) => (it.score.kind === "teknisk" ? it.score.value : 0);

/**
 * Kandidater: de n med højeste tekniske score uden nedtrend (ingen krypto, medmindre `crypto`). Har en af dem en frisk
 * analyse (≤ 3 dage), genbruges den – og friske analyser blandt de 10 bedste kommer gratis med i sammenligningen.
 */
export function pickCandidates(items: readonly ScreenItem[], saved: readonly SavedAnalysis[], today: string, o: { n?: number; crypto?: boolean } = {}) {
  const n = o.n ?? BEST_BUY.candidates, fresh = new Map(saved.filter((a) => days(a.date, today) <= BEST_BUY.freshDays).map((a) => [a.symbol, a]));
  const pool = items.filter((it) => it.trend !== "ned" && (o.crypto || !isCrypto(it.symbol))).sort((a, b) => techOf(b) - techOf(a)).slice(0, 10);
  const reuse = pool.flatMap((it) => (fresh.has(it.symbol) ? [fresh.get(it.symbol)!] : []));
  const run = pool.slice(0, n).filter((it) => !fresh.has(it.symbol)).map((it) => ({ symbol: it.symbol, name: it.name, tech: techOf(it) }));
  return { run, reuse, pool: pool.length };
}

export interface BuyRank {
  a: SavedAnalysis; total: number; points: number; buy: boolean; inZone: boolean | null; reasons: string[]; warnings: string[];
}

/** Rangerer færdige analyser: samlet score + anbefaling + om kursen er i købszonen + sikkerhed − konflikter. */
export function rankBuys(list: readonly SavedAnalysis[], prices: ReadonlyMap<string, number> = new Map()): { best: BuyRank | null; ranked: BuyRank[] } {
  const ranked = list.map((a) => {
    const areas = areaScores(a.technical, a.ai), total = totalScore(areas), price = prices.get(a.symbol) ?? a.price;
    const rec = a.ai.recommendation, buy = BUY.includes(rec), z = a.ai.buyZone;
    const lo = Math.min(z.low, z.high), hi = Math.max(z.low, z.high), hasZone = lo > 0 && hi > 0;
    const inZone = hasZone ? price >= lo * 0.97 && price <= hi * 1.03 : null, farAbove = hasZone && price > hi * 1.1;
    const warn = conflicts(areas, null, rec);
    const points = total + (rec === "Stærkt køb" ? 8 : rec === "Køb" ? 4 : rec === "Sælg" || rec === "Reducér" ? -15 : 0)
      + (inZone ? 5 : farAbove ? -8 : 0) + (a.ai.confidence.score - 5) - 4 * warn.length;
    const reasons = [
      `Samlet score ${total}/100 og anbefalingen "${rec}" (sikkerhed ${a.ai.confidence.score}/10).`,
      inZone ? "Kursen lå i AI'ens købszone ved vurderingen." : farAbove ? "Kursen ligger over 10 % over købszonen – overvej at vente." : hasZone ? "Kursen er tæt på, men uden for købszonen." : "",
      ...areas.filter((x) => x.score != null && x.score >= 70).map((x) => `${x.label}: ${x.score}/100.`),
    ].filter(Boolean);
    return { a, total, points, buy, inZone, reasons, warnings: warn };
  }).sort((x, y) => y.points - x.points);
  const best = ranked.find((r) => r.buy && r.total >= BEST_BUY.minScore) ?? null;
  return { best, ranked };
}

export interface BestBuyProgress { step: "scan" | "ai"; done: number; total: number; current?: string }

/** Hele kørslen. Fejl i én analyse stopper ikke de andre. */
export async function findBestBuy(sv: Pick<UiServices, "stockScan" | "stocks" | "stockAnalysis" | "macro">, today: string, onProgress: (p: BestBuyProgress) => void, crypto = false) {
  onProgress({ step: "scan", done: 0, total: 1 });
  const { items, source } = await loadStockItems(sv);
  const { run, reuse } = pickCandidates(items, sv.stockAnalysis.list(), today, { crypto });
  const results: SavedAnalysis[] = [...reuse], failed: string[] = [];
  let done = 0;
  onProgress({ step: "ai", done, total: run.length, current: run.map((r) => r.name).join(", ") });
  // Højst 3 samtidig (typisk 30-90 s pr. analyse)
  await Promise.all(run.map(async (c) => {
    try { results.push(await runStockAnalysis(sv, c.symbol)); } catch { failed.push(c.name); }
    onProgress({ step: "ai", done: ++done, total: run.length, current: run.filter((r) => !results.some((x) => x.symbol === r.symbol) && !failed.includes(r.name)).map((r) => r.name).join(", ") });
  }));
  if (!results.length) throw new Error(failed.length ? "AI-vurderingen kunne ikke laves lige nu. Prøv igen om lidt." : "Ingen aktier at vurdere lige nu.");
  const prices = new Map(items.map((it) => [it.symbol, it.price]));
  return { ...rankBuys(results, prices), source, scanned: items.length, analysed: run.length, reused: reuse.length, failed, date: today };
}
export type BestBuyResult = Awaited<ReturnType<typeof findBestBuy>>;
