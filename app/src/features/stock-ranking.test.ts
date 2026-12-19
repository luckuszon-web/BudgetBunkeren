import { describe, expect, it } from "vitest";
import { listScores, rankByScore } from "./stock-ranking";
import { viewOf } from "./stock-view";
import type { SavedAnalysis } from "@/services/schemas-stocks";

const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2025, 0, 1) + i * 864e5).toISOString().slice(0, 10));
const chart = (symbol: string, f: (i: number) => number) => { const c = Array.from({ length: 300 }, (_, i) => f(i)); return { symbol, name: symbol, currency: "DKK", exchange: "", price: c[299]!, d: days(300), c, fetchedAt: "" }; };
const area = (score: number) => ({ score, data: "god" as const, text: "" });
const saved = (symbol: string, s: number): SavedAnalysis => ({ symbol, name: symbol, currency: "DKK", date: "2026-12-01", price: 1, technical: s,
  ai: { recommendation: "Hold", summary: "", areas: { regnskab: area(s), nyheder: area(s), marked: area(s), vaerdi: area(s) }, technical: "", fundamental: "", shortTerm: "", longTerm: "", risks: [], buyZone: { low: 0, high: 0, text: "" }, confidence: { score: 5, text: "" }, news: [], missing: [], company: null, thesis: "", scenarios: null, catalysts: [], changeMind: [], alerts: [], alertChanges: [] }, handled: [] });

describe("score og rangering på oversigten", () => {
  it("samlet score fra gemt analyse, ellers teknisk; samlede først og højest øverst", () => {
    const up = viewOf(chart("UP", (i) => 100 + i * 0.5 + Math.sin(i / 3) * 2)), down = viewOf(chart("DOWN", (i) => (i < 240 ? 100 + i * 0.3 : 172 - (i - 240) * 1.2)));
    const a = viewOf(chart("A", (i) => 100 + i * 0.1)), b = viewOf(chart("B", (i) => 100 + i * 0.1));
    const scores = listScores([up, down, a, b], [saved("A", 40), saved("B", 80)]);
    expect(scores.get("A")).toMatchObject({ value: 40, kind: "samlet", recommendation: "Hold" });
    expect(scores.get("UP")!.kind).toBe("teknisk");
    expect(scores.get("UP")!.value).toBeGreaterThan(scores.get("DOWN")!.value);
    expect(rankByScore([down, a, up, b], scores).map((v) => v.chart.symbol)).toEqual(["B", "A", "UP", "DOWN"]);
  });
});
