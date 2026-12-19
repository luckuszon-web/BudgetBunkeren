/**
 * Dybere regnskabsanalyse: kvalitet (marginer, ROE/ROIC), aktionærafkast (udbytte + tilbagekøb), Piotroski F-score,
 * historisk værdiansættelse og et omvendt DCF ("hvilken vækst er der betalt for?"). Kun tal fra Yahoos regnskab og kurser.
 * Rene funktioner; testes i stock-deep.test.ts. Illustrative beregninger – ingen garanti.
 */
import type { Fundamentals, PriceHistory } from "@/services/schemas-stocks";
import type { KeyFinancials } from "./stock-fundamentals";

type V = Fundamentals["annual"][number]["values"];
const div = (a: number | null | undefined, b: number | null | undefined) => (a == null || b == null || !Number.isFinite(a) || !Number.isFinite(b) || b === 0 ? null : a / b);
const neg = (v: number | undefined) => (v == null ? null : -v);

export interface QualityYear { date: string; grossMargin: number | null; roe: number | null; roic: number | null }
export interface Quality {
  years: QualityYear[];
  grossMargin: number | null; roe: number | null; roic: number | null; roa: number | null;
  rndShare: number | null; capexShare: number | null; interestCover: number | null;
  /** Udbytte pr. aktie de seneste 12 mdr. ÷ kurs, og hvor stor en del af overskuddet der udbetales. */
  divYield: number | null; payout: number | null; divYears: number;
  /** (Udbytte + tilbagekøb) ÷ markedsværdi, seneste regnskabsår. */
  shareholderYield: number | null; buybackYield: number | null;
  /** Ændring i antal aktier pr. år (negativ = tilbagekøb, positiv = udvanding). */
  shareChange: number | null;
  /** Årlig vækst i frit cash flow over de år, der er data for (kun når første og sidste år er positive). */
  fcfGrowth: number | null;
}

export function quality(f: Fundamentals, fin: KeyFinancials, history: PriceHistory | null, price: number): Quality {
  const a = f.annual, v: V = a[a.length - 1]?.values ?? {};
  const roic = (x: V) => (x.ebit == null || !x.investedCapital || x.investedCapital <= 0 ? null : (x.ebit * (1 - Math.min(Math.max(x.taxRate ?? 0.22, 0), 0.5))) / x.investedCapital);
  const roe = (x: V) => (x.equity && x.equity > 0 ? div(x.netIncome, x.equity) : null);
  const years = a.map((y) => ({ date: y.date, grossMargin: div(y.values.grossProfit, y.values.revenue), roe: roe(y.values), roic: roic(y.values) }));
  // Udbytte fra kursdata (pr. aktie, kursvaluta): seneste 12 mdr. og antal kalenderår med udbytte
  const ds = history?.dividends ?? [], lastDay = history?.d[history.d.length - 1] ?? "";
  const yearAgo = lastDay ? new Date(Date.parse(lastDay) - 365 * 864e5).toISOString().slice(0, 10) : "";
  const ttmDiv = ds.filter((x) => x.date > yearAgo).reduce((s, x) => s + x.amount, 0);
  const mc = fin.valuation.marketCap, paid = neg(v.dividendsPaid), bought = neg(v.buybacks);
  const sh = a.filter((y) => y.values.shares).map((y) => y.values.shares!), shYears = a.length >= 2 ? (Date.parse(a[a.length - 1]!.date) - Date.parse(a[0]!.date)) / (365.25 * 864e5) : 0;
  const fcfs = a.map((y) => y.values.fcf), f0 = fcfs[0], f1 = fcfs[fcfs.length - 1];
  return {
    years,
    grossMargin: div(v.grossProfit, v.revenue), roe: roe(v), roic: roic(v), roa: div(v.netIncome, v.totalAssets),
    rndShare: div(v.rnd, v.revenue), capexShare: div(neg(v.capex), v.revenue), interestCover: v.interest && v.interest > 0 ? div(v.ebit, v.interest) : null,
    divYield: ttmDiv > 0 && price > 0 ? ttmDiv / price : ds.length ? 0 : null,
    payout: paid != null && v.netIncome && v.netIncome > 0 ? paid / v.netIncome : null,
    divYears: new Set(ds.map((x) => x.date.slice(0, 4))).size,
    shareholderYield: mc && (paid != null || bought != null) ? ((paid ?? 0) + Math.max(bought ?? 0, 0)) / mc : null,
    buybackYield: mc && bought != null ? Math.max(bought, 0) / mc : null,
    shareChange: sh.length >= 2 && shYears >= 0.9 ? (sh[sh.length - 1]! / sh[0]!) ** (1 / shYears) - 1 : null,
    fcfGrowth: f0 && f1 && f0 > 0 && f1 > 0 && shYears >= 0.9 ? (f1 / f0) ** (1 / shYears) - 1 : null,
  };
}

export interface FScoreItem { label: string; ok: boolean | null }
/** Piotroski F-score: 9 enkle tjek af om økonomien bliver stærkere (seneste år mod året før). */
export function piotroski(f: Fundamentals): { score: number; max: number; items: FScoreItem[] } | null {
  const a = f.annual;
  if (a.length < 2) return null;
  const t = a[a.length - 1]!.values, p = a[a.length - 2]!.values;
  const roa = (x: V) => div(x.netIncome, x.totalAssets), lev = (x: V) => div(x.longDebt ?? x.debt, x.totalAssets);
  const cr = (x: V) => div(x.currentAssets, x.currentLiabilities), gm = (x: V) => div(x.grossProfit, x.revenue), at = (x: V) => div(x.revenue, x.totalAssets);
  const cmp = (x: number | null, y: number | null, better: "up" | "down") => (x == null || y == null ? null : better === "up" ? x > y : x < y);
  const items: FScoreItem[] = [
    { label: "Overskud (positivt afkast på aktiver)", ok: roa(t) == null ? null : roa(t)! > 0 },
    { label: "Positiv pengestrøm fra driften", ok: t.opCashFlow == null ? null : t.opCashFlow > 0 },
    { label: "Højere afkast på aktiver end året før", ok: cmp(roa(t), roa(p), "up") },
    { label: "Pengestrømmen er større end overskuddet", ok: t.opCashFlow == null || t.netIncome == null ? null : t.opCashFlow > t.netIncome },
    { label: "Mindre langfristet gæld i forhold til aktiver", ok: cmp(lev(t), lev(p), "down") },
    { label: "Bedre likviditet (current ratio)", ok: cmp(cr(t), cr(p), "up") },
    { label: "Ingen nye aktier udstedt", ok: t.shares == null || p.shares == null ? null : t.shares <= p.shares * 1.005 },
    { label: "Højere bruttomargin", ok: cmp(gm(t), gm(p), "up") },
    { label: "Højere omsætning pr. aktiv (effektivitet)", ok: cmp(at(t), at(p), "up") },
  ];
  const known = items.filter((i) => i.ok != null);
  return known.length >= 6 ? { score: known.filter((i) => i.ok).length, max: known.length, items } : null;
}

export interface HistValRow { date: string; price: number | null; pe: number | null; ps: number | null; fcfYield: number | null }
/** P/E, P/S og FCF-afkast ved hvert regnskabsårs slutning (kurs fra ugehistorikken), så i dag kan sammenlignes med aktiens eget leje. */
export function historicValuation(f: Fundamentals, fin: KeyFinancials, history: PriceHistory | null, price: number): { rows: HistValRow[]; avgPe: number | null; avgPs: number | null } | null {
  const mc = fin.valuation.marketCap, lastShares = f.annual[f.annual.length - 1]?.values.shares;
  if (!history || !mc || !price) return null;
  const perPrice = mc / price;
  const rows = f.annual.map((y) => {
    let i = -1; for (let k = 0; k < history.d.length && history.d[k]! <= y.date; k++) i = k;
    const px = i >= 0 ? history.c[i]! : null, ratio = y.values.shares && lastShares ? y.values.shares / lastShares : 1;
    const cap = px == null ? null : px * perPrice * ratio, ni = y.values.netIncome;
    return { date: y.date, price: px, pe: ni && ni > 0 ? div(cap, ni) : null, ps: div(cap, y.values.revenue), fcfYield: div(y.values.fcf, cap) };
  }).filter((r) => r.price != null);
  if (!rows.length) return null;
  // Median (ikke gennemsnit), så ét år med næsten intet overskud (P/E på flere hundrede) ikke trækker skævt
  const avg = (xs: (number | null)[]) => { const ok = xs.filter((x): x is number => x != null && x > 0).sort((a, b) => a - b); const m = ok.length >> 1; return ok.length >= 2 ? (ok.length % 2 ? ok[m]! : (ok[m - 1]! + ok[m]!) / 2) : null; };
  return { rows, avgPe: avg(rows.map((r) => r.pe)), avgPs: avg(rows.map((r) => r.ps)) };
}

export const DCF = { rate: 0.09, terminal: 0.025, years: 10 } as const;
export interface ReverseDcf { impliedGrowth: number | null; above: boolean; below: boolean; fcf: number; ev: number; basis: string; fairAt: { g: number; price: number }[] }
/**
 * Omvendt DCF: hvilken årlig vækst i frit cash flow i 10 år (9 % afkastkrav, 2,5 % vækst derefter) forklarer dagens
 * virksomhedsværdi? Plus en "fair kurs" ved 0, 5 og 10 % vækst. Kun når frit cash flow er positivt.
 */
export function reverseDcf(f: Fundamentals, fin: KeyFinancials, price: number): ReverseDcf | null {
  const mc = fin.valuation.marketCap, last = f.annual[f.annual.length - 1]?.values;
  if (!mc || !last || !price) return null;
  const q = f.quarterly.slice(-4), ttm = q.length === 4 && q.every((x) => x.values.fcf != null) ? q.reduce((s, x) => s + x.values.fcf!, 0) : null;
  const fcf = ttm ?? last.fcf ?? null, netDebt = (last.debt ?? 0) - (last.cash ?? 0), ev = mc + netDebt;
  if (fcf == null || fcf <= 0 || ev <= 0) return null;
  const { rate: r, terminal: tg, years: n } = DCF;
  const value = (g: number) => {
    let pv = 0, cf = fcf;
    for (let t = 1; t <= n; t++) { cf *= 1 + g; pv += cf / (1 + r) ** t; }
    return pv + (cf * (1 + tg)) / (r - tg) / (1 + r) ** n;
  };
  let lo = -0.5, hi = 1, impliedGrowth: number | null = null;
  const above = value(hi) < ev, below = value(lo) > ev;
  if (!above && !below) { for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (value(mid) < ev) lo = mid; else hi = mid; } impliedGrowth = (lo + hi) / 2; }
  const perPrice = mc / price;
  return {
    impliedGrowth, above, below, fcf, ev, basis: ttm != null ? `seneste 12 mdr. til ${q[3]!.date}` : `regnskabsåret til ${f.annual[f.annual.length - 1]!.date}`,
    fairAt: [0, 0.05, 0.1].map((g) => ({ g, price: Math.max(0, (value(g) - netDebt) / perPrice) })),
  };
}
