/**
 * Samler den dybe analyse (risiko, kvalitet, F-score, historisk værdiansættelse, omvendt DCF) for én aktie –
 * bruges både af analysesiden og som data til AI-vurderingen. Rene funktioner; testes i stock-deep.test.ts.
 */
import type { AnalysisData } from "@/services/schemas-stocks";
import type { StockChart } from "@/services/stocks-repository";
import type { KeyFinancials } from "./stock-fundamentals";
import { DCF, historicValuation, piotroski, quality, reverseDcf } from "./stock-quality";
import { riskMetrics } from "./stock-risk";

export function deepAnalysis(chart: StockChart, data: AnalysisData | null, fin: KeyFinancials | null, indexes: readonly StockChart[]) {
  const f = data?.fundamentals ?? null, h = data?.history ?? null, ok = !!(f && fin && f.annual.length);
  return {
    risk: riskMetrics(chart, h, indexes),
    quality: ok ? quality(f!, fin!, h, chart.price) : null,
    fscore: ok ? piotroski(f!) : null,
    hist: ok ? historicValuation(f!, fin!, h, chart.price) : null,
    dcf: ok ? reverseDcf(f!, fin!, chart.price) : null,
  };
}
export type DeepAnalysis = ReturnType<typeof deepAnalysis>;

const r = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const pct = (v: number | null | undefined) => (v == null ? null : r(v * 100, 1));

/** Den dybe analyse i kompakt form til AI'en (procenter som tal, kurser i aktiens valuta). */
export function deepPayload(d: DeepAnalysis) {
  const { risk: k, quality: q, fscore, hist, dcf } = d;
  return {
    risiko: {
      volatilitet_1_år_pct: pct(k.vol1y), største_fald_1_år_pct: pct(k.maxDd1y), største_fald_i_historikken_pct: pct(k.maxDdAll), historik_år: k.ddYears,
      under_højeste_kurs_nogensinde_i_historikken_pct: pct(k.fromTopAll), beta_1_år: r(k.beta), sammenlignet_med: k.index || null,
      relativ_styrke_pct_point: { "3_mdr": pct(k.rel.m3), "6_mdr": pct(k.rel.m6), "12_mdr": pct(k.rel.m12) },
      årligt_kursafkast_pct: { "3_år": pct(k.cagr.y3), "5_år": pct(k.cagr.y5), "10_år": pct(k.cagr.y10) }, andel_stigende_uger_1_år_pct: pct(k.upWeeks),
    },
    kvalitet: q ? {
      bruttomargin_pct: pct(q.grossMargin), roe_pct: pct(q.roe), roic_pct: pct(q.roic), roa_pct: pct(q.roa), forskning_af_omsætning_pct: pct(q.rndShare),
      investeringer_af_omsætning_pct: pct(q.capexShare), rentedækning_x: r(q.interestCover, 1), vækst_frit_cash_flow_pr_år_pct: pct(q.fcfGrowth),
      udvikling: q.years.map((y) => ({ år_slut: y.date, bruttomargin_pct: pct(y.grossMargin), roe_pct: pct(y.roe), roic_pct: pct(y.roic) })),
    } : "Mangler.",
    aktionærafkast: q ? {
      udbytteafkast_12_mdr_pct: pct(q.divYield), udbytteandel_af_overskud_pct: pct(q.payout), år_med_udbytte: q.divYears,
      tilbagekøb_af_markedsværdi_pct: pct(q.buybackYield), samlet_aktionærafkast_pct: pct(q.shareholderYield), ændring_antal_aktier_pr_år_pct: pct(q.shareChange),
    } : "Mangler.",
    piotroski_f_score: fscore ? { point: fscore.score, ud_af: fscore.max, tjek: fscore.items.map((i) => `${i.ok == null ? "?" : i.ok ? "✓" : "✗"} ${i.label}`) } : "Mangler.",
    historisk_værdiansættelse: hist ? {
      pr_regnskabsår: hist.rows.map((x) => ({ år_slut: x.date, kurs: x.price, pe: r(x.pe, 1), ps: r(x.ps, 1), fcf_afkast_pct: pct(x.fcfYield) })),
      median_pe: r(hist.avgPe, 1), median_ps: r(hist.avgPs, 1),
    } : "Mangler.",
    omvendt_dcf: dcf ? {
      forklaring: `Den årlige vækst i frit cash flow i ${DCF.years} år (afkastkrav ${DCF.rate * 100} %, ${DCF.terminal * 100} % derefter), som dagens virksomhedsværdi svarer til.`,
      indregnet_vækst_pr_år_pct: dcf.above ? "over 100" : dcf.below ? "under -50" : pct(dcf.impliedGrowth), frit_cash_flow_grundlag: dcf.basis,
      fair_kurs_ved_vækst: dcf.fairAt.map((x) => ({ vækst_pct: x.g * 100, kurs: r(x.price) })),
    } : "Kan ikke beregnes (negativt eller manglende frit cash flow).",
  };
}
