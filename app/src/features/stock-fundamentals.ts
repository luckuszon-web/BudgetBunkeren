/**
 * Regnskab og værdiansættelse for én aktie ud fra Yahoos regnskabs-tidsserie. Rene funktioner; testes i stock-fundamentals.test.ts.
 * Regnskabet kan være i en anden valuta end kursen (fx Vestas: EUR mod DKK) – `fx` = 1 enhed regnskabsvaluta i kursvaluta.
 */
import type { Fundamentals } from "@/services/schemas-stocks";

export interface YearRow {
  date: string; revenue: number | null; growth: number | null; netIncome: number | null; netMargin: number | null; ebit: number | null; ebitMargin: number | null;
  ebitda: number | null; opCashFlow: number | null; fcf: number | null; debt: number | null; cash: number | null; currentRatio: number | null; equity: number | null;
}
export interface Valuation { marketCap: number | null; pe: number | null; ps: number | null; pb: number | null; fcfYield: number | null; evEbitda: number | null; netDebtEbitda: number | null; basis: string }
export interface KeyFinancials { currency: string; years: YearRow[]; ttm: { date: string; revenue: number | null; netIncome: number | null; ebit: number | null } | null; quarterGrowth: { date: string; revenue: number | null; netIncome: number | null } | null; valuation: Valuation }

const div = (a: number | null | undefined, b: number | null | undefined) => (a == null || b == null || b === 0 ? null : a / b);
const num = (v: number | undefined) => (v == null || !Number.isFinite(v) ? null : v);

export function keyFinancials(f: Fundamentals, price: number, priceCurrency: string, fx: number | null): KeyFinancials {
  const years: YearRow[] = f.annual.map((a, k) => {
    const v = a.values, prev = f.annual[k - 1]?.values;
    return {
      date: a.date, revenue: num(v.revenue), growth: prev?.revenue && v.revenue != null ? v.revenue / prev.revenue - 1 : null,
      netIncome: num(v.netIncome), netMargin: div(v.netIncome, v.revenue), ebit: num(v.ebit), ebitMargin: div(v.ebit, v.revenue), ebitda: num(v.ebitda),
      opCashFlow: num(v.opCashFlow), fcf: num(v.fcf), debt: num(v.debt), cash: num(v.cash), currentRatio: div(v.currentAssets, v.currentLiabilities), equity: num(v.equity),
    };
  });
  const q = f.quarterly, last4 = q.slice(-4);
  const sum = (k: "revenue" | "netIncome" | "ebit") => (last4.length === 4 && last4.every((x) => x.values[k] != null) ? last4.reduce((a, x) => a + x.values[k]!, 0) : null);
  const ttm = last4.length === 4 ? { date: last4[3]!.date, revenue: sum("revenue"), netIncome: sum("netIncome"), ebit: sum("ebit") } : null;
  const yAgo = q.length >= 5 ? q[q.length - 5]! : null, now = q[q.length - 1];
  const quarterGrowth = yAgo && now ? { date: now.date, revenue: div(now.values.revenue, yAgo.values.revenue) != null ? now.values.revenue! / yAgo.values.revenue! - 1 : null,
    netIncome: yAgo.values.netIncome && yAgo.values.netIncome > 0 && now.values.netIncome != null ? now.values.netIncome / yAgo.values.netIncome - 1 : null } : null;

  // Markedsværdi i regnskabsvalutaen
  const latest = years[years.length - 1], shares = f.annual[f.annual.length - 1]?.values.shares ?? null;
  const p = priceCurrency === "GBp" ? price / 100 : price, priceCur = priceCurrency === "GBp" ? "GBP" : priceCurrency;
  const rate = !f.currency || f.currency === priceCur ? 1 : fx;
  const marketCap = shares && rate ? (p * shares) / rate : null;
  const ni = ttm?.netIncome ?? latest?.netIncome ?? null, rev = ttm?.revenue ?? latest?.revenue ?? null;
  const ebitda = latest?.ebitda ?? null, netDebt = latest?.debt != null && latest.cash != null ? latest.debt - latest.cash : null;
  return {
    currency: f.currency, years, ttm, quarterGrowth,
    valuation: {
      marketCap, pe: ni != null && ni > 0 ? div(marketCap, ni) : null, ps: div(marketCap, rev), pb: latest?.equity && latest.equity > 0 ? div(marketCap, latest.equity) : null,
      fcfYield: div(latest?.fcf, marketCap), evEbitda: f.evEbitda, netDebtEbitda: ebitda && ebitda > 0 ? div(netDebt, ebitda) : null,
      basis: ttm?.netIncome != null ? `seneste 12 mdr. til ${ttm.date}` : latest ? `regnskabsåret til ${latest.date}` : "",
    },
  };
}

/** Store beløb kort: "102,4 mia. DKK". Offentlige regnskabstal – ikke brugerens egne beløb. */
export function fmtBig(v: number | null, cur = ""): string {
  if (v == null) return "–";
  const a = Math.abs(v), sign = v < 0 ? "−" : "";
  const [n, unit] = a >= 1e9 ? [a / 1e9, "mia."] : a >= 1e6 ? [a / 1e6, "mio."] : [a, ""];
  return `${sign}${n.toLocaleString("da-DK", { maximumFractionDigits: n >= 100 ? 0 : 1 })}${unit ? " " + unit : ""}${cur ? " " + cur : ""}`;
}
export const fmtX = (v: number | null) => (v == null ? "–" : `${v.toLocaleString("da-DK", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}x`);
