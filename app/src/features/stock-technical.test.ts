import { describe, expect, it } from "vitest";
import { bollingerSeries, emaSeries, macdSeries, rsiSeries, smaSeries, technicalAnalysis } from "./stock-technical";

const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2025, 0, 1) + i * 864e5).toISOString().slice(0, 10));
const chart = (c: number[]) => ({ c, d: days(c.length), price: c[c.length - 1]! });

describe("tekniske indikatorer", () => {
  it("SMA, EMA, RSI, MACD og Bollinger regner rigtigt", () => {
    expect(smaSeries([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]);
    const e = emaSeries([1, 2, 3, 4, 5], 3);            // start = snit af 1,2,3 = 2; k = 0,5
    expect(e).toEqual([null, null, 2, 3, 4]);
    expect(rsiSeries([1, 2, 3, 4, 5, 6], 3).at(-1)).toBe(100);
    const flat = Array(60).fill(10);
    expect(macdSeries(flat).macd.at(-1)).toBeCloseTo(0);
    const bb = bollingerSeries(flat);
    expect(bb.upper.at(-1)).toBe(10); expect(bb.lower.at(-1)).toBe(10);
  });
  it("stabil optrend giver høj score, nedtrend lav – og et death cross opdages", () => {
    const up = Array.from({ length: 300 }, (_, i) => 100 + i * 0.5 + Math.sin(i / 3) * 2);
    const t = technicalAnalysis(chart(up));
    expect(t.trend).toBe("op");
    expect(t.score).toBeGreaterThanOrEqual(65);
    expect(t.items.map((i) => i.id)).toEqual(["sma", "macd", "boll", "ema", "rsi"]);
    expect(t.items.reduce((a, i) => a + i.max, 0)).toBe(100);

    const down = Array.from({ length: 300 }, (_, i) => (i < 240 ? 100 + i * 0.3 : 172 - (i - 240) * 1.2));
    const d = technicalAnalysis(chart(down));
    expect(d.trend).toBe("ned");
    expect(d.score).toBeLessThan(40);
    expect(d.items[0]!.text).toMatch(/Death cross/);
    expect(d.values.rsi!).toBeLessThan(30);
  });
  it("kort historik: ingen fejl, men neutrale vurderinger", () => {
    const t = technicalAnalysis(chart(Array.from({ length: 40 }, (_, i) => 50 + i)));
    expect(t.values.sma200).toBeNull();
    expect(t.items[0]!.text).toMatch(/For kort kurshistorik/);
  });
});
