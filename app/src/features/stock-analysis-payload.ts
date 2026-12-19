/**
 * Data til AI-vurderingen af én aktie: kun offentlige tal, som appen selv har hentet og beregnet (ingen af brugerens data).
 * Holdes kompakt; tal rundes. Ren funktion; testes i stock-analysis.test.ts.
 */
import type { StockChart } from "@/services/stocks-repository";
import type { AnalysisData } from "@/services/schemas-stocks";
import type { KeyFinancials } from "./stock-fundamentals";
import { stockStats } from "./stock-signals";
import { volumeRatio, type Technical } from "./stock-technical";
import type { StockAlert } from "@/services/schemas-stock-watch";
import { describeRule } from "../../../supabase/functions/_shared/stock-alerts.ts";
import { isCrypto } from "../../../supabase/functions/_shared/yahoo.ts";
import { deepAnalysis, deepPayload, type DeepAnalysis } from "./stock-deep";

const r = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const mio = (v: number | null) => (v == null ? null : Math.round(v / 1e6));
const pct = (v: number | null) => (v == null ? null : r(v * 100, 1));

export function analysisPayload(o: {
  chart: StockChart; tech: Technical; fin: KeyFinancials | null; data: AnalysisData | null; indexes: StockChart[]; macro: unknown; today: string;
  /** Brugerens alarmer på aktien (kun regler/niveauer) – så AI kan foreslå at beholde, justere eller fjerne dem. */
  alerts?: readonly Pick<StockAlert, "id" | "title" | "rule" | "priority" | "purpose" | "active">[];
  /** Færdigberegnet dyb analyse (ellers beregnes den her). */
  deep?: DeepAnalysis;
}) {
  const { chart, tech, fin } = o, s = stockStats(chart), crypto = isCrypto(chart.symbol);
  const deep = deepPayload(o.deep ?? deepAnalysis(chart, o.data, fin, o.indexes));
  return {
    dato_i_dag: o.today,
    aktie: { symbol: chart.symbol, navn: chart.name, type: crypto ? "kryptovaluta" : "værdipapir", børs: chart.exchange, valuta: chart.currency, kurs: chart.price, kursdato: tech.date },
    kursudvikling_pct: { "1_dag": pct(s.change1d), "1_måned": pct(s.change1m), "1_år": pct(s.change1y), fra_52u_top: pct(s.fromHigh) },
    "52_uger": { top: s.high52, bund: s.low52 },
    teknisk: {
      appens_score_0_100: tech.score, trend: tech.trend, indikatorer: tech.values,
      vurdering: tech.items.map((i) => ({ indikator: i.title, point: `${i.points}/${i.max}`, tekst: i.text })),
      støtte: tech.levels.support, modstand: tech.levels.resistance,
      volumen_seneste_dag_mod_50_dages_snit: volumeRatio(chart.v),
    },
    regnskab: fin ? {
      valuta: fin.currency, beløb_i: "mio.",
      år: fin.years.map((y) => ({ periode_slut: y.date, omsætning: mio(y.revenue), vækst_pct: pct(y.growth), nettoresultat: mio(y.netIncome), overskudsgrad_pct: pct(y.netMargin),
        ebit: mio(y.ebit), ebit_margin_pct: pct(y.ebitMargin), ebitda: mio(y.ebitda), driftens_pengestrøm: mio(y.opCashFlow), frit_cash_flow: mio(y.fcf),
        gæld: mio(y.debt), likvider: mio(y.cash), current_ratio: r(y.currentRatio), egenkapital: mio(y.equity) })),
      seneste_12_mdr: fin.ttm ? { til: fin.ttm.date, omsætning: mio(fin.ttm.revenue), nettoresultat: mio(fin.ttm.netIncome), ebit: mio(fin.ttm.ebit) } : null,
      seneste_kvartal_mod_året_før_pct: fin.quarterGrowth ? { kvartal: fin.quarterGrowth.date, omsætning: pct(fin.quarterGrowth.revenue), nettoresultat: pct(fin.quarterGrowth.netIncome) } : null,
      kvartaler: (o.data?.fundamentals?.quarterly ?? []).map((q) => ({ periode_slut: q.date, omsætning: mio(q.values.revenue ?? null), nettoresultat: mio(q.values.netIncome ?? null), ebit: mio(q.values.ebit ?? null) })),
    } : crypto ? "Findes ikke – kryptovaluta har intet regnskab." : "Mangler – Yahoo havde ingen regnskabstal for denne aktie.",
    værdiansættelse: fin ? {
      grundlag: fin.valuation.basis, markedsværdi_mio: mio(fin.valuation.marketCap), pe: r(fin.valuation.pe, 1), ps: r(fin.valuation.ps, 1), pb: r(fin.valuation.pb, 1),
      fcf_afkast_pct: pct(fin.valuation.fcfYield), ev_ebitda: r(fin.valuation.evEbitda, 1), ev_ebitda_dato: o.data?.fundamentals?.evEbitdaDate ?? "", nettogæld_ebitda: r(fin.valuation.netDebtEbitda, 1),
    } : crypto ? "Findes ikke – kryptovaluta har ingen indtjening at værdiansætte ud fra." : "Mangler.",
    ...deep,
    nyheder: o.data?.news.length ? o.data.news.map((n) => ({ dato: n.date, kilde: n.publisher, overskrift: n.title })) : "Ingen nyheder fundet.",
    marked: {
      indeks: o.indexes.map((c) => { const x = stockStats(c); return { navn: c.symbol === "^OMXC25" ? "C25" : c.symbol === "^GSPC" ? "S&P 500" : c.name, "1_måned_pct": pct(x.change1m), "1_år_pct": pct(x.change1y), over_200_dages_snit: x.ma200 == null ? null : x.price > x.ma200 }; }),
      samfundstal: o.macro ?? "Ikke hentet.",
    },
    eksisterende_alarmer: (o.alerts ?? []).filter((a) => a.active).slice(0, 15).map((a) => ({ id: a.id, navn: a.title, regel: describeRule(a.rule, chart.currency), prioritet: a.priority, formål: a.purpose, conds: a.rule.conds, mode: a.rule.mode, tf: a.rule.tf })),
  };
}
