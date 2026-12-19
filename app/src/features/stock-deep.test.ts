import { describe, expect, it } from "vitest";
import { AiStockSchema, AnalysisDataSchema, type Fundamentals } from "@/services/schemas-stocks";
import { parseHistory } from "../../../supabase/functions/_shared/yahoo";
import { keyFinancials } from "./stock-fundamentals";
import { historicValuation, piotroski, quality, reverseDcf } from "./stock-quality";
import { maxDrawdown, riskMetrics } from "./stock-risk";
import { deepAnalysis, deepPayload } from "./stock-deep";

const days = (n: number, start = Date.UTC(2025, 0, 1), step = 1) => Array.from({ length: n }, (_, i) => new Date(start + i * step * 864e5).toISOString().slice(0, 10));
const chart = (symbol: string, f: (i: number) => number, n = 300) => { const c = Array.from({ length: n }, (_, i) => f(i)); return { symbol, name: symbol, currency: "DKK", exchange: "", price: c[n - 1]!, d: days(n), c, fetchedAt: "" }; };

const fund: Fundamentals = {
  currency: "DKK", evEbitda: 12, evEbitdaDate: "2026-11-01",
  annual: [
    { date: "2024-12-31", values: { revenue: 1000, netIncome: 100, ebit: 150, fcf: 80, opCashFlow: 120, totalAssets: 2000, longDebt: 400, currentAssets: 500, currentLiabilities: 400, grossProfit: 600, shares: 100, equity: 800, investedCapital: 1000, taxRate: 0.2, debt: 400, cash: 100 } },
    { date: "2025-12-31", values: { revenue: 1200, netIncome: 150, ebit: 200, fcf: 120, opCashFlow: 180, totalAssets: 2100, longDebt: 350, currentAssets: 600, currentLiabilities: 400, grossProfit: 760, shares: 98, equity: 900, investedCapital: 1100, taxRate: 0.2, debt: 350, cash: 150,
      dividendsPaid: -60, buybacks: -40, capex: -50, rnd: 120, interest: 20 } },
  ],
  quarterly: [],
};

describe("dyb aktieanalyse", () => {
  it("største fald og risikotal mod indekset", () => {
    expect(maxDrawdown([100, 120, 60, 90, 130])).toBeCloseTo(-0.5);
    const ix = chart("^OMXC25", (i) => 100 * (1 + 0.01 * Math.sin(i)));
    const st = chart("NOVO-B.CO", (i) => 100 * (1 + 0.02 * Math.sin(i)));
    const k = riskMetrics(st, null, [ix]);
    expect(k.beta).toBeCloseTo(2, 1);
    expect(k.index).toBe("C25");
    expect(k.vol1y).toBeGreaterThan(0);
    expect(k.cagr.y5).toBeNull();
    const h = { d: days(530, Date.UTC(2016, 0, 4), 7), c: Array.from({ length: 530 }, (_, i) => 100 * 1.1 ** (i / 52)), dividends: [] };
    expect(riskMetrics(st, h, [ix]).cagr.y5).toBeCloseTo(0.1, 2);
  });

  it("kvalitet, aktionærafkast og F-score", () => {
    const fin = keyFinancials(fund, 100, "DKK", null); // markedsværdi = 100 × 98 = 9.800
    const h = { d: ["2025-03-01", "2025-09-01", "2026-03-01", "2026-06-01"], c: [90, 95, 100, 100], dividends: [{ date: "2025-03-01", amount: 1 }, { date: "2026-03-01", amount: 2 }] };
    const q = quality(fund, fin, h, 100);
    expect(q.grossMargin).toBeCloseTo(760 / 1200);
    expect(q.roic).toBeCloseTo((200 * 0.8) / 1100);
    expect(q.divYield).toBeCloseTo(0.02);
    expect(q.payout).toBeCloseTo(0.4);
    expect(q.shareholderYield).toBeCloseTo(100 / 9800);
    expect(q.shareChange).toBeLessThan(0);
    expect(q.interestCover).toBe(10);
    const f = piotroski(fund)!;
    expect(f).toMatchObject({ score: 9, max: 9 });
  });

  it("historisk værdiansættelse og omvendt DCF", () => {
    const fin = keyFinancials(fund, 100, "DKK", null);
    const h = { d: ["2024-12-27", "2025-12-26", "2026-06-01"], c: [50, 80, 100], dividends: [] };
    const hv = historicValuation(fund, fin, h, 100)!;
    expect(hv.rows[0]!.pe).toBeCloseTo((50 * 98 * (100 / 98)) / 100);
    expect(hv.rows[1]!.pe).toBeCloseTo((80 * 98) / 150);
    const d = reverseDcf(fund, fin, 100)!;
    expect(d.impliedGrowth).not.toBeNull();
    // Værdi ved den indregnede vækst = dagens kurs; højere vækst = højere værdi
    expect(d.fairAt[2]!.price).toBeGreaterThan(d.fairAt[0]!.price);
    expect(reverseDcf({ ...fund, annual: [{ ...fund.annual[1]!, values: { ...fund.annual[1]!.values, fcf: -5 } }] }, fin, 100)).toBeNull();
  });

  it("payload til AI og krypto uden regnskab", () => {
    const st = chart("BTC-USD", (i) => 100 + i);
    const d = deepAnalysis(st, null, null, []);
    expect(d.quality).toBeNull();
    const p = deepPayload(d);
    expect(p.kvalitet).toBe("Mangler.");
    expect(p.risiko.volatilitet_1_år_pct).not.toBeNull();
  });

  it("ugekurser med udbytte fra Yahoo, Zod og ældre AI-svar", () => {
    const raw = { chart: { result: [{ meta: { symbol: "X", currency: "DKK", gmtoffset: 0 }, timestamp: [1735689600, 1736294400], indicators: { quote: [{ close: [10, 11] }] },
      events: { dividends: { a: { amount: 0.5, date: 1735689600 }, b: { amount: -1, date: 1736294400 } } } }] } };
    const h = parseHistory(raw)!;
    expect(h).toEqual({ d: ["2025-01-01", "2025-01-08"], c: [10, 11], dividends: [{ date: "2025-01-01", amount: 0.5 }] });
    expect(AnalysisDataSchema.parse({ fundamentals: null, news: [], fx: null }).history).toBeNull();
    expect(AnalysisDataSchema.parse({ fundamentals: null, news: [], fx: null, history: { d: ["2025-01-01"], c: [1, 2] } }).history).toBeNull();
    const area = { score: 50, data: "god", text: "" };
    const old = AiStockSchema.parse({ recommendation: "Hold", summary: "", areas: { regnskab: area, nyheder: area, marked: area, vaerdi: area }, technical: "", fundamental: "", shortTerm: "", longTerm: "", confidence: { score: 5, text: "" } });
    expect(old).toMatchObject({ thesis: "", scenarios: null, catalysts: [], changeMind: [] });
    const sc = { low: 90, high: 110, prob: 50, text: "x" };
    expect(AiStockSchema.parse({ ...old, scenarios: { bear: sc, base: sc, bull: sc } }).scenarios?.base.prob).toBe(50);
  });
});

import { fixRevenue } from "../../../supabase/functions/_shared/yahoo";
describe("omsætning fra Yahoo", () => {
  it("OperatingRevenue, der afviger fra bruttoavance + vareforbrug, erstattes", () => {
    expect(fixRevenue({ date: "2025-12-31", values: { revenue: 729, grossProfit: 250, costOfRevenue: 59 } }).values).toEqual({ revenue: 309, grossProfit: 250 });
    expect(fixRevenue({ date: "2025-12-31", values: { revenue: 300, grossProfit: 250, costOfRevenue: 59 } }).values.revenue).toBe(300);
    expect(fixRevenue({ date: "2025-12-31", values: { revenue: 300, totalRevenue: 320 } }).values).toEqual({ revenue: 320 });
  });
});
