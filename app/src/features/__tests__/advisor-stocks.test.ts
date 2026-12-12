import { describe, expect, it } from "vitest";
import type { SavedAnalysis } from "@/services/schemas-stocks";
import { isStockQuestion, stockContext } from "../advisor-stocks";
import type { ScreenItem } from "../screen-items";

const item = (symbol: string, score: number): ScreenItem => ({ symbol, name: symbol + " A/S", currency: "DKK", exchange: "CPH", price: 100, change1d: 0.01, change1y: 0.2, score: { value: score, kind: "teknisk" }, trend: "op", volRatio: 1.6, bar: "2026-12-11" });
const saved = (symbol: string, rec: string, date = "2026-12-10") => ({ symbol, name: symbol, currency: "DKK", date, price: 100, technical: 80, handled: [],
  ai: { recommendation: rec, summary: "Kort", confidence: { score: 7, text: "" } } }) as unknown as SavedAnalysis;

describe("rådgiverens aktiesøgning", () => {
  it("genkender aktiespørgsmål", () => {
    expect(isStockQuestion("Find aktier med teknisk score over 85")).toBe(true);
    expect(isStockQuestion("Hvor kan jeg spare penge?")).toBe(false);
  });
  it("finder høj score + købsanbefaling og dem der mangler vurdering", () => {
    const items = [item("AAA", 92), item("BBB", 88), item("CCC", 86), item("DDD", 60), item("EEE", 90)];
    const s = [saved("AAA", "Køb"), saved("BBB", "Hold"), saved("EEE", "Stærkt køb", "2026-10-01"), saved("DDD", "Køb")];
    const c = stockContext(items, s, "2026-12-12", "test");
    expect(c.data.opfylder_begge.map((r) => r.symbol)).toEqual(["AAA"]);          // EEE's vurdering er for gammel, DDD har for lav score
    expect(c.data.antal_med_hoej_score).toBe(4);
    expect(c.pending.map((p) => p.symbol)).toEqual(["EEE", "CCC"]);                // gammel eller ingen vurdering
    expect(c.data.andre_vurderinger.map((a) => a.symbol)).toEqual(["DDD"]);
    expect(c.data.hoej_teknisk_score[0]).toMatchObject({ symbol: "AAA", teknisk_score: 92, aendring_1_aar_pct: 20, ai_vurdering: { anbefaling: "Køb" } });
  });
});
