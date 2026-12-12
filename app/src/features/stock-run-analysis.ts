/** Kør en fuld AI-vurdering af én aktie uden for analysesiden (fx fra rådgiveren) – samme data og payload som siden; gemmes i "Dine analyser". */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import { todayIso } from "@/lib/today";
import { macroLines } from "./macro";
import { macroSnapshot } from "./macro-advisor";
import { macroSummary } from "./macro-summary";
import type { UiServices } from "./services-context";
import { analysisPayload } from "./stock-analysis-payload";
import { keyFinancials } from "./stock-fundamentals";
import { technicalAnalysis } from "./stock-technical";
import { STOCK_INDEXES } from "./stock-universe";
import { shortName } from "./stock-view";

export async function runStockAnalysis(sv: Pick<UiServices, "stocks" | "stockAnalysis" | "macro">, symbol: string): Promise<SavedAnalysis> {
  const charts = await sv.stocks.load([symbol, ...STOCK_INDEXES]);
  const chart = charts.find((c) => c.symbol === symbol);
  if (!chart) throw new Error(`Kunne ikke hente kurser for ${symbol}.`);
  const tech = technicalAnalysis(chart);
  const data = await sv.stockAnalysis.data(symbol, shortName(chart), chart.currency).catch(() => null);
  const md = await sv.macro.load().catch(() => sv.macro.cached());
  const macro = md ? (() => { const l = macroLines(md); return macroSnapshot(l, macroSummary(l)); })() : null;
  const fin = data?.fundamentals?.annual.length ? keyFinancials(data.fundamentals, chart.price, chart.currency, data.fx) : null;
  const indexes = charts.filter((c) => STOCK_INDEXES.includes(c.symbol) && c.symbol !== symbol);
  const ai = await sv.stockAnalysis.analyze(analysisPayload({ chart, tech, fin, data, indexes, macro, today: todayIso() }));
  const old = sv.stockAnalysis.list().find((a) => a.symbol === symbol);
  const a: SavedAnalysis = { symbol, name: shortName(chart), currency: chart.currency, date: todayIso(), price: chart.price, technical: tech.score, ai, handled: old?.handled ?? [] };
  sv.stockAnalysis.save(a);
  return a;
}
