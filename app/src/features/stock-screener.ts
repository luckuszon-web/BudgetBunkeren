/**
 * Screener: find aktier med de højeste scorer i udvalgte lister. Teknisk score beregnes i appen (gratis, ingen AI);
 * aktier med en gemt fuld analyse vises med samlet score. Ren funktion `screenRows`; testes i stock-screener.test.ts.
 */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import type { StockChart } from "@/services/stocks-repository";
import { listScores, rankByScore, type ListScore } from "./stock-ranking";
import { technicalAnalysis } from "./stock-technical";
import { CRYPTO, DK_C25, DK_MID, EUROPA, NORDEN, SP500, USA_LARGE } from "../../../supabase/functions/_shared/stock-lists.ts";
import { viewOf, type StockView } from "./stock-view";

export interface ScreenSource { id: string; title: string; hint: string; symbols?: readonly string[] }
export const SCREEN_SOURCES: ScreenSource[] = [
  { id: "dk", title: "Danmark C25", hint: "de 25 største", symbols: DK_C25 },
  { id: "dk_mid", title: "Danmark – mellemstore", hint: "uden for C25", symbols: DK_MID },
  { id: "norden", title: "Norden", hint: "Sverige, Norge, Finland", symbols: NORDEN },
  { id: "europa", title: "Europa", hint: "store selskaber", symbols: EUROPA },
  { id: "usa", title: "USA – store", hint: "ca. 80 kendte selskaber", symbols: USA_LARGE },
  { id: "sp500", title: "USA – S&P 500", hint: "alle 500 – hurtigst med nattens scanning", symbols: SP500 },
  { id: "krypto", title: "Krypto", hint: "de ca. 35 største kryptovalutaer i USD – meget svingende", symbols: CRYPTO },
  { id: "undervalued_large_caps", title: "Undervurderede store", hint: "Yahoos liste, USA – skifter løbende" },
  { id: "undervalued_growth_stocks", title: "Undervurderet vækst", hint: "Yahoos liste, USA – skifter løbende" },
  { id: "growth_technology_stocks", title: "Vækst-tech", hint: "Yahoos liste, USA – skifter løbende" },
  { id: "aggressive_small_caps", title: "Små vækstselskaber", hint: "Yahoos liste, USA – mere risiko" },
  { id: "day_gainers", title: "Dagens vindere", hint: "Yahoos liste, USA – skifter hver dag" },
  { id: "most_actives", title: "Mest handlede i dag", hint: "Yahoos liste, USA – skifter hver dag" },
];
export const DEFAULT_SOURCES = ["dk", "dk_mid", "norden", "europa", "usa"];
/** Med nattens scanning er S&P 500 lige så hurtig – så tages den med som standard. */
export const DEFAULT_SOURCES_SCAN = [...DEFAULT_SOURCES, "sp500"];

export interface ScreenRow { view: StockView; score: ListScore; trend: "op" | "ned" | "blandet" }
export interface ScreenOpts { uptrend?: boolean; minScore?: number; limit?: number }

export function screenRows(charts: readonly StockChart[], saved: readonly SavedAnalysis[], o: ScreenOpts = {}): ScreenRow[] {
  const views = charts.filter((c) => c.c.length >= 60).map(viewOf), scores = listScores(views, saved);
  const rows = views.map((v) => ({ view: v, score: scores.get(v.chart.symbol)!, trend: technicalAnalysis(v.chart).trend, chart: v.chart }));
  return rankByScore(rows, scores)
    .filter((r) => (!o.uptrend || r.trend === "op") && r.score.value >= (o.minScore ?? 0))
    .slice(0, o.limit ?? 25).map(({ view, score, trend }) => ({ view, score, trend }));
}
