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
const DK_MID = ["SCHO.CO", "NETC.CO", "ALK-B.CO", "DNORD.CO", "CHEMM.CO", "HLUN-A.CO", "DFDS.CO", "NORTHM.CO", "MATAS.CO", "SOLAR-B.CO", "PAAL-B.CO", "RILBA.CO",
  "BOOZT-DKK.CO", "TIV.CO", "NTG.CO", "CBRAIN.CO", "HARB-B.CO", "STG.CO", "COLUM.CO", "BIOPOR.CO", "GJ.CO", "PARKEN.CO"];
const uniq = (xs: string[]) => [...new Set(xs)];
export const SCREEN_SOURCES: ScreenSource[] = [
  { id: "dk", title: "Danmark C25", hint: "de 25 største", symbols: group("Danske") },
  { id: "dk_mid", title: "Danmark – mellemstore", hint: "uden for C25", symbols: DK_MID },
  { id: "norden", title: "Norden", hint: "Sverige, Norge, Finland", symbols: uniq(["VOLV-B.ST", "ERIC-B.ST", "ATCO-A.ST", "INVE-B.ST", "HM-B.ST", "SEB-A.ST", "SAND.ST", "ASSA-B.ST", "ABB.ST", "AZN.ST", "EVO.ST", "HEXA-B.ST", "SWED-A.ST", "ESSITY-B.ST", "SKF-B.ST",
    "ALFA.ST", "BOL.ST", "ELUX-B.ST", "EPI-A.ST", "GETI-B.ST", "INDU-C.ST", "LATO-B.ST", "NIBE-B.ST", "SAAB-B.ST", "SCA-B.ST", "SHB-A.ST", "SINCH.ST", "SKA-B.ST", "TELIA.ST", "TEL2-B.ST", "LIFCO-B.ST", "ADDT-B.ST", "BEIJ-B.ST", "SECU-B.ST",
    "EQNR.OL", "DNB.OL", "MOWI.OL", "TEL.OL", "NHY.OL", "ORK.OL", "YAR.OL", "KOG.OL", "AKRBP.OL", "SALM.OL", "GJF.OL", "STB.OL", "SUBC.OL", "AKER.OL", "NOD.OL", "BAKKA.OL",
    "NOKIA.HE", "NDA-FI.HE", "SAMPO.HE", "KNEBV.HE", "NESTE.HE", "UPM.HE", "WRT1V.HE", "FORTUM.HE", "ELISA.HE", "KESKOB.HE", "STERV.HE", "ORNBV.HE", "METSO.HE", "VALMT.HE", "HUH1V.HE"]) },
  { id: "europa", title: "Europa", hint: "store selskaber", symbols: uniq([...group("Europa"), "SIE.DE", "ALV.DE", "DTE.DE", "AIR.PA", "OR.PA", "TTE.PA", "SAN.PA", "BNP.PA", "RMS.PA", "SU.PA", "UBSG.SW", "ZURN.SW", "SHEL.L", "AZN.L", "HSBA.L", "ULVR.L", "RIO.L", "BP.L", "GSK.L", "ADYEN.AS", "INGA.AS", "PRX.AS", "ITX.MC", "SAN.MC", "IBE.MC", "ENEL.MI", "ISP.MI", "RACE.MI",
    "BAS.DE", "BAYN.DE", "BMW.DE", "MBG.DE", "VOW3.DE", "ADS.DE", "MUV2.DE", "IFX.DE", "DBK.DE", "RHM.DE", "DHL.DE", "EOAN.DE", "AI.PA", "CS.PA", "DG.PA", "KER.PA", "SAF.PA", "CAP.PA", "EL.PA",
    "STLAM.MI", "UCG.MI", "ENI.MI", "G.MI", "HEIA.AS", "PHIA.AS", "ASM.AS", "WKL.AS", "AD.AS", "BBVA.MC", "TEF.MC", "AMS.MC", "ABBN.SW", "CFR.SW", "LONN.SW", "HOLN.SW", "SREN.SW",
    "DGE.L", "LSEG.L", "REL.L", "BATS.L", "RR.L", "BA.L", "LLOY.L", "BARC.L", "NG.L", "VOD.L"]) },
  { id: "usa", title: "USA – store", hint: "ca. 80 kendte selskaber", symbols: uniq([...group("USA"), "AVGO", "LLY", "UNH", "HD", "COST", "WMT", "MRK", "PEP", "ABBV", "CRM", "ORCL", "AMD", "NFLX", "ADBE", "MA", "BAC",
    "CSCO", "ACN", "TMO", "ABT", "DHR", "MCD", "IBM", "INTU", "QCOM", "TXN", "AMAT", "GE", "CAT", "HON", "UNP", "LOW", "SBUX", "NKE", "DIS", "CMCSA", "VZ", "T", "PFE", "AMGN", "GILD", "BMY",
    "CVX", "COP", "GS", "MS", "WFC", "C", "BLK", "SPGI", "AXP", "PYPL", "BKNG", "UBER", "NOW", "PLTR", "PANW", "CRWD", "SHOP", "ISRG", "LMT", "RTX", "DE", "MDT", "PM", "MO", "TGT"]) },
  { id: "undervalued_large_caps", title: "Undervurderede store", hint: "Yahoos liste, USA – skifter løbende" },
  { id: "undervalued_growth_stocks", title: "Undervurderet vækst", hint: "Yahoos liste, USA – skifter løbende" },
  { id: "growth_technology_stocks", title: "Vækst-tech", hint: "Yahoos liste, USA – skifter løbende" },
  { id: "aggressive_small_caps", title: "Små vækstselskaber", hint: "Yahoos liste, USA – mere risiko" },
  { id: "day_gainers", title: "Dagens vindere", hint: "Yahoos liste, USA – skifter hver dag" },
  { id: "most_actives", title: "Mest handlede i dag", hint: "Yahoos liste, USA – skifter hver dag" },
];
export const DEFAULT_SOURCES = ["dk", "dk_mid", "norden", "europa", "usa"];

export interface ScreenRow { view: StockView; score: ListScore; trend: "op" | "ned" | "blandet" }
export interface ScreenOpts { uptrend?: boolean; minScore?: number; limit?: number }

export function screenRows(charts: readonly StockChart[], saved: readonly SavedAnalysis[], o: ScreenOpts = {}): ScreenRow[] {
  const views = charts.filter((c) => c.c.length >= 60).map(viewOf), scores = listScores(views, saved);
  const rows = views.map((v) => ({ view: v, score: scores.get(v.chart.symbol)!, trend: technicalAnalysis(v.chart).trend, chart: v.chart }));
  return rankByScore(rows, scores)
    .filter((r) => (!o.uptrend || r.trend === "op") && r.score.value >= (o.minScore ?? 0))
    .slice(0, o.limit ?? 25).map(({ view, score, trend }) => ({ view, score, trend }));
}
