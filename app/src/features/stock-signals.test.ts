import { describe, expect, it } from "vitest";
import { ageText, rsi, stockSignals, stockSignalsWithAge, stockStats } from "./stock-signals";

const chart = (c: number[]) => ({ c, price: c[c.length - 1]! });
const ids = (c: number[]) => stockSignals(chart(c)).map((s) => s.id);
const line = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(1, n - 1));

describe("aktie-signaler", () => {
  it("RSI: lige op = 100, lige ned = 0", () => {
    expect(rsi(line(30, 10, 40))).toBe(100);
    expect(rsi(line(30, 40, 10))).toBeCloseTo(0, 5);
    expect(rsi([1, 2, 3])).toBeNull();
  });
  it("nøgletal: top, bund, fald fra top og 200-dages snit", () => {
    const s = stockStats(chart([...line(200, 100, 200), ...line(100, 200, 150)]));
    expect(s.high52).toBe(200);
    expect(s.fromHigh).toBeCloseTo(-0.25, 2);
    expect(s.ma200).not.toBeNull();
    expect(s.change1y).not.toBeNull();
  });
  it("stort fald fra toppen + tæt på bunden + hurtigt fald", () => {
    expect(ids([...line(250, 100, 200), ...line(30, 200, 100)])).toEqual(expect.arrayContaining(["drop", "low", "oversold"]));
  });
  it("vender op over 200-dages snittet efter en lang nedtur", () => {
    const down = line(300, 200, 100), up = line(12, 100, 135);
    expect(ids([...down, ...up])).toContain("turnUp");
    expect(ids(down)).not.toContain("turnUp");
  });
  it("ny top for året", () => {
    expect(ids(line(300, 100, 200))).toContain("high");
    expect(ids(line(300, 100, 200))).not.toContain("drop");
  });
  it("alder: hvor længe signalet har været der", () => {
    const c = [...line(300, 200, 100), ...line(12, 100, 135)];
    const turn = stockSignalsWithAge(chart(c)).find((x) => x.id === "turnUp")!;
    expect(turn.age).toBeGreaterThanOrEqual(0);
    expect(turn.age).toBeLessThan(10);
    expect(ageText(0)).toBe("ny i dag");
    expect(ageText(60)).toBe("i over 2 måneder");
  });
  it("for lidt historik → ingen signaler", () => {
    expect(ids(line(30, 100, 50))).toEqual([]);
  });
});
