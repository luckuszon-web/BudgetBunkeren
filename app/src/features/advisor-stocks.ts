/**
 * Rådgiverens aktiesøgning: når et spørgsmål handler om aktier, får rådgiveren en liste over aktier med høj teknisk score
 * (nattens scanning eller appens egen scanning) + gemte AI-vurderinger med anbefaling. Kun offentlige kursdata – ingen af dine tal.
 * Aktier med høj score uden frisk vurdering kan analyseres fra chatten (`runStockAnalysis`) – brugeren trykker selv (koster AI-kald).
 */
import type { SavedAnalysis } from "@/services/schemas-stocks";
import type { UiServices } from "./services-context";
import { itemsFromCharts, itemsFromScan, rankItems, type ScreenItem } from "./screen-items";
import { DEFAULT_SOURCES, SCREEN_SOURCES } from "./stock-screener";

export const MIN_TECH = 85, BUY = ["Stærkt køb", "Køb"], FRESH_DAYS = 14, MAX_PENDING = 5;
export const isStockQuestion = (q: string) => /aktie|ticker|teknisk score|købsanbefal|købs anbefal|s&p|c25|watchlist|krypto|crypto|bitcoin|ethereum/i.test(q);

const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 864e5;
const tech = (it: ScreenItem, saved: Map<string, SavedAnalysis>) => (it.score.kind === "teknisk" ? it.score.value : saved.get(it.symbol)?.technical ?? 0);

/** Dataene til rådgiveren (JSON-venligt) + hvilke aktier med høj score der mangler en frisk AI-vurdering. */
export function stockContext(items: readonly ScreenItem[], savedList: readonly SavedAnalysis[], today: string, source: string) {
  const saved = new Map(savedList.map((a) => [a.symbol, a]));
  const vurdering = (sym: string) => { const a = saved.get(sym); return a ? { dato: a.date, anbefaling: a.ai.recommendation, teknisk_ved_vurdering: a.technical, sikkerhed_1_10: a.ai.confidence.score, kort: a.ai.summary.slice(0, 300) } : null; };
  const high = items.filter((it) => tech(it, saved) >= MIN_TECH).sort((a, b) => tech(b, saved) - tech(a, saved));
  const row = (it: ScreenItem) => ({ symbol: it.symbol, navn: it.name, teknisk_score: tech(it, saved), trend: it.trend, kurs: it.price, valuta: it.currency,
    aendring_1_aar_pct: it.change1y == null ? null : Math.round(it.change1y * 1000) / 10, volumen_mod_normal: it.volRatio == null ? null : Math.round(it.volRatio * 10) / 10, seneste_dag: it.bar, ai_vurdering: vurdering(it.symbol) });
  const isBuy = (s: string) => { const a = saved.get(s); return !!a && BUY.includes(a.ai.recommendation) && days(a.date, today) <= FRESH_DAYS; };
  const pending = high.filter((it) => { const a = saved.get(it.symbol); return !a || days(a.date, today) > FRESH_DAYS; }).slice(0, MAX_PENDING);
  return {
    pending: pending.map((it) => ({ symbol: it.symbol, name: it.name })),
    data: {
      kilde: source, gennemgaaet: items.length, graense_teknisk_score: MIN_TECH, frisk_vurdering_dage: FRESH_DAYS,
      opfylder_begge: high.filter((it) => isBuy(it.symbol)).map(row),
      hoej_teknisk_score: high.slice(0, 25).map(row),
      antal_med_hoej_score: high.length,
      mangler_ai_vurdering: pending.map((it) => it.symbol),
      andre_vurderinger: savedList.filter((a) => !high.some((h) => h.symbol === a.symbol)).slice(0, 10).map((a) => ({ symbol: a.symbol, navn: a.name, dato: a.date, anbefaling: a.ai.recommendation, teknisk_ved_vurdering: a.technical })),
    },
  };
}

/** Henter aktierne (teknisk score pr. aktie): nattens scanning, ellers appens egen scanning af de faste lister (gemmes 6 t på enheden). */
export async function loadStockItems(sv: Pick<UiServices, "stockScan" | "stocks" | "stockAnalysis">): Promise<{ items: ScreenItem[]; source: string }> {
  // Uden gemte analyser, så scoren altid er den aktuelle tekniske (vurderingerne lægges på i stockContext)
  const saved: SavedAnalysis[] = [];
  const rows = await sv.stockScan.list().catch(() => null);
  if (rows) return { items: rankItems([itemsFromScan(rows, saved)]), source: `nattens scanning (${rows.length} aktier: S&P 500, Danmark, Norden, Europa)` };
  const symbols = SCREEN_SOURCES.filter((s) => DEFAULT_SOURCES.includes(s.id)).flatMap((s) => s.symbols ?? []);
  const charts = await sv.stocks.scan(symbols);
  return { items: rankItems([itemsFromCharts(charts, saved)]), source: `appens egen scanning (${charts.length} aktier: Danmark, Norden, Europa, USA)` };
}
