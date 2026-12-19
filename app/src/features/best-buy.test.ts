import { describe, expect, it } from "vitest";
import type { SavedAnalysis } from "@/services/schemas-stocks";
import type { ScreenItem } from "./screen-items";
import { pickCandidates, rankBuys } from "./best-buy";

const item = (symbol: string, tech: number, trend: ScreenItem["trend"] = "op"): ScreenItem => ({ symbol, name: symbol, currency: "DKK", exchange: "", price: 100, change1d: 0, change1y: 0, score: { value: tech, kind: "teknisk" }, trend, volRatio: null, bar: null });
const area = (score: number) => ({ score, data: "god" as const, text: "" });
const saved = (symbol: string, s: number, rec: SavedAnalysis["ai"]["recommendation"], date = "2026-12-18", zone = { low: 95, high: 105 }): SavedAnalysis => ({ symbol, name: symbol, currency: "DKK", date, price: 100, technical: s, handled: [],
  ai: { recommendation: rec, summary: "", areas: { regnskab: area(s), nyheder: area(s), marked: area(s), vaerdi: area(s) }, technical: "", fundamental: "", shortTerm: "", longTerm: "", risks: [], buyZone: { ...zone, text: "" }, confidence: { score: 6, text: "" }, news: [], missing: [], company: null, thesis: "", scenarios: null, catalysts: [], changeMind: [], alerts: [], alertChanges: [] } });

describe("Find bedste køb nu", () => {
  it("kandidater: højeste tekniske score uden nedtrend og krypto; friske analyser genbruges", () => {
    const items = [item("A", 90), item("B", 95, "ned"), item("C", 88), item("BTC-USD", 99), item("D", 80), item("E", 70)];
    const r = pickCandidates(items, [saved("C", 70, "Køb"), saved("E", 70, "Køb"), saved("A", 70, "Køb", "2026-12-01")], "2026-12-19");
    expect(r.run.map((x) => x.symbol)).toEqual(["A", "D"]);
    expect(r.reuse.map((x) => x.symbol)).toEqual(["C", "E"]);
    expect(pickCandidates(items, [], "2026-12-19", { crypto: true }).run[0]!.symbol).toBe("BTC-USD");
  });
  it("rangering: køb med høj score og kurs i zonen vinder; ingen køb = intet bedste", () => {
    const { best, ranked } = rankBuys([saved("HOLD", 80, "Hold"), saved("BUY", 72, "Køb"), saved("FAR", 75, "Køb", "2026-12-18", { low: 50, high: 60 })]);
    expect(best?.a.symbol).toBe("BUY");
    expect(best?.inZone).toBe(true);
    expect(ranked.find((r) => r.a.symbol === "FAR")!.reasons.join(" ")).toMatch(/over købszonen/);
    expect(rankBuys([saved("X", 80, "Afvent"), saved("Y", 50, "Køb")]).best).toBeNull();
  });
});
