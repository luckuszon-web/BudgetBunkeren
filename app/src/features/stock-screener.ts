/**
 * Screener: find aktier med de højeste scorer i udvalgte lister. Teknisk score beregnes i appen (gratis, ingen AI);
 * aktier med en gemt fuld analyse vises med samlet score. Ren funktion `screenRows`; testes i stock-screener.test.ts.
 */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import type { StockChart } from "@/services/stocks-repository";
import { listScores, rankByScore, type ListScore } from "./stock-ranking";
import { technicalAnalysis } from "./stock-technical";
import { STOCK_GROUPS } from "./stock-universe";
import { viewOf, type StockView } from "./stock-view";

const group = (t: string) => STOCK_GROUPS.find((g) => g.title.startsWith(t))?.symbols ?? [];
export interface ScreenSource { id: string; title: string; hint: string; symbols?: string[] }
export const SCREEN_SOURCES: ScreenSource[] = [
  { id: "dk", title: "Danmark", hint: "C25", symbols: group("Danske") },
  { id: "norden", title: "Norden", hint: "Sverige, Norge, Finland", symbols: ["VOLV-B.ST", "ERIC-B.ST", "ATCO-A.ST", "INVE-B.ST", "HM-B.ST", "SEB-A.ST", "SAND.ST", "ASSA-B.ST", "ABB.ST", "AZN.ST", "EVO.ST", "HEXA-B.ST", "SWED-A.ST", "ESSITY-B.ST", "SKF-B.ST", "EQNR.OL", "DNB.OL", "MOWI.OL", "TEL.OL", "NHY.OL", "ORK.OL", "YAR.OL", "KOG.OL", "NOKIA.HE", "NDA-FI.HE", "SAMPO.HE", "KNEBV.HE", "NESTE.HE", "UPM.HE", "WRT1V.HE"] },
  { id: "europa", title: "Europa", hint: "store selskaber", symbols: [...group("Europa"), "SIE.DE", "ALV.DE", "DTE.DE", "AIR.PA", "OR.PA", "TTE.PA", "SAN.PA", "BNP.PA", "RMS.PA", "SU.PA", "UBSG.SW", "ZURN.SW", "SHEL.L", "AZN.L", "HSBA.L", "ULVR.L", "RIO.L", "BP.L", "GSK.L", "ADYEN.AS", "INGA.AS", "PRX.AS", "ITX.MC", "SAN.MC", "IBE.MC", "ENEL.MI", "ISP.MI", "RACE.MI"] },
  { id: "usa", title: "USA – store", hint: "kendte selskaber", symbols: [...group("USA"), "AVGO", "LLY", "UNH", "HD", "COST", "WMT", "MRK", "PEP", "ABBV", "CRM", "ORCL", "AMD", "NFLX", "ADBE", "MA", "BAC"] },
  { id: "undervalued_large_caps", title: "Undervurderede store", hint: "Yahoos liste, USA" },
  { id: "undervalued_growth_stocks", title: "Undervurderet vækst", hint: "Yahoos liste, USA" },
  { id: "growth_technology_stocks", title: "Vækst-tech", hint: "Yahoos liste, USA" },
  { id: "most_actives", title: "Mest handlede i dag", hint: "Yahoos liste, USA" },
];

export interface ScreenRow { view: StockView; score: ListScore; trend: "op" | "ned" | "blandet" }
export interface ScreenOpts { uptrend?: boolean; minScore?: number; limit?: number }

export function screenRows(charts: readonly StockChart[], saved: readonly SavedAnalysis[], o: ScreenOpts = {}): ScreenRow[] {
  const views = charts.filter((c) => c.c.length >= 60).map(viewOf), scores = listScores(views, saved);
  const rows = views.map((v) => ({ view: v, score: scores.get(v.chart.symbol)!, trend: technicalAnalysis(v.chart).trend, chart: v.chart }));
  return rankByScore(rows, scores)
    .filter((r) => (!o.uptrend || r.trend === "op") && r.score.value >= (o.minScore ?? 0))
    .slice(0, o.limit ?? 25).map(({ view, score, trend }) => ({ view, score, trend }));
}
