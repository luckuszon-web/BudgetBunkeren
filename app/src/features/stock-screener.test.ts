import { describe, expect, it } from "vitest";
import { SCREEN_SOURCES, screenRows } from "./stock-screener";

const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2025, 0, 1) + i * 864e5).toISOString().slice(0, 10));
const chart = (symbol: string, f: (i: number) => number, n = 300) => { const c = Array.from({ length: n }, (_, i) => f(i)); return { symbol, name: symbol, currency: "DKK", exchange: "", price: c[n - 1]!, d: days(n), c, fetchedAt: "" }; };

describe("screener", () => {
  it("højeste score først; filter på optrend og mindstescore; for korte serier udelades", () => {
    const up = chart("UP", (i) => 100 + i * 0.5 + Math.sin(i / 3) * 2), down = chart("DOWN", (i) => (i < 240 ? 100 + i * 0.3 : 172 - (i - 240) * 1.2)), short = chart("NY", (i) => 10 + i, 30);
    const all = screenRows([down, up, short], []);
    expect(all.map((r) => r.view.chart.symbol)).toEqual(["UP", "DOWN"]);
    expect(screenRows([down, up], [], { uptrend: true }).map((r) => r.view.chart.symbol)).toEqual(["UP"]);
    expect(screenRows([down, up], [], { minScore: 101 })).toEqual([]);
  });
  it("lister: faste lister har symboler, Yahoo-lister hentes via serveren", () => {
    expect(SCREEN_SOURCES.find((s) => s.id === "dk")!.symbols!.length).toBeGreaterThan(20);
    expect(SCREEN_SOURCES.filter((s) => !s.symbols).map((s) => s.id)).toContain("undervalued_large_caps");
  });
});
