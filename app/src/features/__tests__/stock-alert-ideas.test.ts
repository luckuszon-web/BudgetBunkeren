import { describe, expect, it } from "vitest";
import type { AiStock } from "@/services/schemas-stocks";
import { alertIdeas, alreadyActive, niceLevel } from "../stock-alert-ideas";
import type { Technical } from "../stock-technical";

const tech = (o: Partial<Technical["values"]> = {}): Technical => ({ date: "2026-11-13", price: 180, score: 60, trend: "op", items: [],
  values: { sma50: 172, sma200: 150, ema20: 178, rsi: 45, macd: 1, signal: 0.5, hist: 0.5, upper: null, lower: null, pctB: null, bandwidth: null, squeeze: false, ...o },
  levels: { support: [150, 166.3], resistance: [209.6, 230] } });

describe("alarmforslag uden AI", () => {
  it("bygger købsniveau, RSI, MACD, kursmål og stop-loss ud fra støtte og modstand", () => {
    const x = alertIdeas(tech(), null);
    expect(x.map((s) => s.title)).toEqual(["Interessant købsniveau", "Positivt teknisk signal", "Trendvending", "Kursmål", "Stop-loss"]);
    expect(x[0]!.rule.conds[0]).toEqual({ ind: "price", op: "below", value: 166 });
    expect(x[3]!.rule.conds[0]).toEqual({ ind: "price", op: "above", value: 210 });
    expect(x[4]!.rule.conds[0]!.value).toBe(147);
  });
  it("bruger AI'ens købszone, og RSI-forslaget droppes, når RSI er høj", () => {
    const x = alertIdeas(tech({ rsi: 70 }), { buyZone: { low: 160, high: 168, text: "" } } as AiStock);
    expect(x[0]!.rule.conds[0]!.value).toBe(168);
    expect(x.some((s) => s.rule.conds[0]!.ind === "rsi")).toBe(false);
  });
  it("runder pænt og genkender aktive alarmer", () => {
    expect(niceLevel(1234)).toBe(1230); expect(niceLevel(166.3)).toBe(166); expect(niceLevel(23.4)).toBe(23.5);
    const s = alertIdeas(tech(), null)[2]!;
    expect(alreadyActive(s, [{ rule: { conds: [{ ind: "macd", op: "bullishCross" }], mode: "all", tf: "daily" } }])).toBe(true);
  });
});
