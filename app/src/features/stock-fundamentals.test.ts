import { describe, expect, it } from "vitest";
import { fmtBig, keyFinancials } from "./stock-fundamentals";
import { areaScores, conflicts, totalScore } from "./stock-score";
import type { AiStock } from "@/services/schemas-stocks";

const fund = (currency: string, quarterly = true) => ({
  currency, evEbitda: 10, evEbitdaDate: "2026-11-01",
  annual: [{ date: "2024-12-31", values: { revenue: 1000, netIncome: 100, fcf: 50, equity: 500, shares: 10, debt: 300, cash: 100, ebitda: 200, currentAssets: 300, currentLiabilities: 200 } },
    { date: "2025-12-31", values: { revenue: 1200, netIncome: 150, fcf: 80, equity: 600, shares: 10, debt: 300, cash: 100, ebitda: 250 } }],
  quarterly: quarterly ? ["2025-09-30", "2025-12-31", "2026-03-31", "2026-06-30", "2026-09-30"].map((date, i) => ({ date, values: { revenue: 300 + i * 10, netIncome: 40 + i } })) : [],
});

describe("regnskab og værdiansættelse", () => {
  it("vækst, marginer, seneste 12 mdr. og nøgletal", () => {
    const k = keyFinancials(fund("DKK"), 300, "DKK", null);
    expect(k.years[1]!.growth).toBeCloseTo(0.2);
    expect(k.years[1]!.netMargin).toBeCloseTo(0.125);
    expect(k.years[0]!.currentRatio).toBeCloseTo(1.5);
    expect(k.ttm).toMatchObject({ date: "2026-09-30", revenue: 310 + 320 + 330 + 340, netIncome: 41 + 42 + 43 + 44 });
    expect(k.quarterGrowth!.revenue).toBeCloseTo(340 / 300 - 1);
    expect(k.valuation.marketCap).toBe(3000);
    expect(k.valuation.pe).toBeCloseTo(3000 / 170);
    expect(k.valuation.pb).toBeCloseTo(5);
    expect(k.valuation.netDebtEbitda).toBeCloseTo(0.8);
    expect(k.valuation.basis).toMatch(/12 mdr/);
  });
  it("regnskab i EUR, kurs i DKK → omregnes; GBp → pund; ukendt valutakurs → ingen markedsværdi", () => {
    expect(keyFinancials(fund("EUR", false), 746, "DKK", 7.46).valuation.marketCap).toBeCloseTo(1000);
    expect(keyFinancials(fund("GBP", false), 500, "GBp", null).valuation.marketCap).toBeCloseTo(50);
    expect(keyFinancials(fund("EUR", false), 746, "DKK", null).valuation.pe).toBeNull();
  });
  it("store tal kort", () => {
    expect(fmtBig(102_434_000_000, "DKK")).toBe("102 mia. DKK");
    expect(fmtBig(-915_000_000)).toBe("−915 mio.");
    expect(fmtBig(null)).toBe("–");
  });
});

const ai = (o: Partial<Record<"regnskab" | "nyheder" | "marked" | "vaerdi", [number, "god" | "begrænset" | "mangler"]>>, recommendation: AiStock["recommendation"] = "Hold") => ({
  recommendation, areas: Object.fromEntries(["regnskab", "nyheder", "marked", "vaerdi"].map((k) => { const [score, data] = o[k as "regnskab"] ?? [50, "god"]; return [k, { score, data, text: "" }]; })),
  technical: "", summary: "", fundamental: "", shortTerm: "", longTerm: "", risks: [], buyZone: { low: 0, high: 0, text: "" }, confidence: { score: 5, text: "" }, news: [], missing: [],
}) as unknown as AiStock;

describe("pointmodel", () => {
  it("vægtet sum, og områder uden data tæller ikke med", () => {
    expect(totalScore(areaScores(80, ai({})))).toBe(Math.round(80 * 0.3 + 50 * 0.7));
    const a = areaScores(60, ai({ nyheder: [0, "mangler"] }));
    expect(a.find((x) => x.key === "nyheder")!.score).toBeNull();
    expect(totalScore(a)).toBe(Math.round((60 * 0.3 + 50 * 0.5) / 0.8));
  });
  it("konflikter: stærk men dyr, teknisk flot men svag økonomi, anbefaling mod scoren", () => {
    expect(conflicts(areaScores(50, ai({ regnskab: [80, "god"], vaerdi: [25, "god"] })), 50, "Hold")[0]).toMatch(/virker dyr/);
    expect(conflicts(areaScores(80, ai({ regnskab: [30, "god"] })), 50, "Hold").join()).toMatch(/økonomien er svag/);
    expect(conflicts(areaScores(30, ai({ regnskab: [30, "god"] })), 50, "Stærkt køb").join()).toMatch(/afviger fra den samlede score/);
    expect(conflicts(areaScores(50, ai({})), 50, "Hold")).toEqual([]);
  });
});
