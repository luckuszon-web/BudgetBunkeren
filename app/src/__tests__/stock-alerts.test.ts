import { describe, expect, it } from "vitest";
import { analysisChange, describeRule, evaluateRule, validRule, weekly, type Rule } from "../../../supabase/functions/_shared/stock-alerts.ts";

const days = (n: number, end = "2026-12-11") => Array.from({ length: n }, (_, i) => new Date(Date.parse(end + "T00:00:00Z") - (n - 1 - i) * 864e5).toISOString().slice(0, 10));
const input = (c: number[], today = "2026-12-12") => ({ d: days(c.length), c, today, currency: "DKK" });
const rule = (r: Partial<Rule> & { conds: Rule["conds"] }): Rule => validRule({ mode: "all", tf: "daily", ...r })!;

describe("alarmmotor", () => {
  it("validering: ukendte indikatorer, forkerte betingelser og manglende værdier afvises", () => {
    expect(validRule({ conds: [{ ind: "price", op: "below", value: 100 }] })).toMatchObject({ mode: "all", tf: "daily" });
    expect(validRule({ conds: [{ ind: "price", op: "below" }] })).toBeNull();
    expect(validRule({ conds: [{ ind: "rsi", op: "bullishCross", value: 30 }] })).toBeNull();
    expect(validRule({ conds: [{ ind: "foo", op: "above", value: 1 }] })).toBeNull();
    expect(validRule({ conds: [{ ind: "price", op: "between", value: 1 }] })).toBeNull();
    expect(validRule({ conds: [{ ind: "macd", op: "bullishCross" }, { ind: "rsi", op: "above", value: 50 }], mode: "atLeast", n: 9 })!.n).toBe(2);
  });
  it("kursniveau: udløses ved skift til opfyldt – ikke igen dagen efter, og ikke to gange på samme handelsdag", () => {
    const r = rule({ conds: [{ ind: "price", op: "below", value: 100 }] });
    const c = Array.from({ length: 60 }, (_, i) => (i < 58 ? 110 : 95));
    const a = evaluateRule(r, input(c), null);
    expect(a).toMatchObject({ fire: true, met: true, lines: ["Kurs under 100 DKK"] });
    expect(evaluateRule(r, input(c), a.state).fire).toBe(false);                      // samme dag igen
    expect(evaluateRule(r, input([...c.slice(1), 94]), a.state).fire).toBe(false);    // stadig under – ingen ny besked
  });
  it("forældede data udløser aldrig", () => {
    const r = rule({ conds: [{ ind: "price", op: "below", value: 100 }] });
    expect(evaluateRule(r, input(Array(60).fill(90), "2026-12-30"), null)).toMatchObject({ fire: false, stale: true });
  });
  it("kryds: kurs bryder et niveau, RSI krydser 30, MACD, golden cross", () => {
    const up = Array.from({ length: 300 }, (_, i) => (i < 250 ? 100 - i * 0.1 : 75 + (i - 250) * 0.9));
    expect(evaluateRule(rule({ conds: [{ ind: "price", op: "crossUp", value: 119 }] }), input(up), null).fire).toBe(true);
    expect(evaluateRule(rule({ conds: [{ ind: "price", op: "crossUp", value: 100 }] }), input(up), null).fire).toBe(false);
    const dip = Array.from({ length: 80 }, (_, i) => (i < 60 ? 100 : i < 78 ? 100 - (i - 59) * 2 : 64 + (i - 77) * 6));
    expect(evaluateRule(rule({ conds: [{ ind: "rsi", op: "crossUp", value: 30 }] }), input(dip), null).fire).toBe(true);
    const combo = rule({ conds: [{ ind: "rsi", op: "crossUp", value: 30 }, { ind: "macd", op: "bearishCross" }, { ind: "price", op: "above", value: 60 }], mode: "atLeast", n: 2 });
    const res = evaluateRule(combo, input(dip), null);
    expect(res.met).toBe(true);
    expect(res.lines).toContain("RSI krydser op over 30");
  });
  it("procent fra start, dagligt udsving og teknisk score", () => {
    const c = Array.from({ length: 260 }, (_, i) => 100 + i * 0.05);
    expect(evaluateRule(rule({ conds: [{ ind: "change", op: "riseBy", value: 10 }], base: 100 }), input(c), null).fire).toBe(true);
    expect(evaluateRule(rule({ conds: [{ ind: "dayMove", op: "moveBy", value: 5 }] }), input([...c, c[259]! * 0.93]), null).fire).toBe(true);
    expect(evaluateRule(rule({ conds: [{ ind: "score", op: "above", value: 50 }] }), input(c), null).fire).toBe(true);
  });
  it("nyheder: ny væsentlig negativ nyhed og 'ingen negative'", () => {
    const c = Array(60).fill(100), news = [{ date: "2026-12-11", impact: "negativ" as const, important: true, title: "Profit warning" }];
    expect(evaluateRule(rule({ conds: [{ ind: "news", op: "negative" }] }), { ...input(c), news }, { bar: "2026-12-10", met: false }).fire).toBe(true);
    expect(evaluateRule(rule({ conds: [{ ind: "news", op: "noNegative" }] }), { ...input(c), news }, null).met).toBe(false);
  });
  it("ugentligt: kun afsluttede uger; tekster", () => {
    const w = weekly(days(10, "2026-12-10"), Array.from({ length: 10 }, (_, i) => i));   // torsdag → igangværende uge tælles ikke
    expect(w.d.at(-1)).toBe("2026-12-06");
    expect(describeRule(rule({ conds: [{ ind: "macd", op: "bullishCross" }, { ind: "ema20", op: "crossUp" }], tf: "weekly" }))).toBe("MACD: positivt kryds (bullish) OG Kursen krydser op over EMA 20 (ugentligt)");
  });
});

describe("analysisChange", () => {
  const prev = { score: 60, trend: "blandet", items: { sma: 15, macd: 10, rsi: 10, boll: 10, ema: 15 } };
  it("første gang og små ændringer giver ingen besked", () => {
    expect(analysisChange(null, { score: 80, trend: "op", items: {} })).toBeNull();
    expect(analysisChange(prev, { score: 70, trend: "blandet", items: prev.items })).toBeNull();
  });
  it("stor ændring nævner hvad der flyttede sig, og trendskifte meldes", () => {
    const t = analysisChange(prev, { score: 78, trend: "op", items: { ...prev.items, sma: 30, macd: 13 } });
    expect(t).toContain("Teknisk score 60 → 78");
    expect(t).toContain("trend (SMA) +15");
    expect(t).toContain("Trenden er vendt op");
  });
  it("måler fra sidst meldte score", () => {
    expect(analysisChange({ ...prev, score: 74, notifiedScore: 60 }, { score: 76, trend: "blandet", items: prev.items })).toContain("60 → 76");
  });
});
