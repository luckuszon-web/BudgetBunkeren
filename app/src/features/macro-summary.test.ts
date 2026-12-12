import { describe, expect, it } from "vitest";
import type { MacroData } from "@/services/macro-repository";
import { macroLines } from "./macro";
import { macroSummary } from "./macro-summary";
import fixture from "./__tests__/macro-fixture.json";

const lines = (patch: Partial<MacroData["series"]> = {}) => macroLines({ ...(fixture as unknown as MacroData), series: { ...(fixture as unknown as MacroData).series, ...patch } });
const ser = (vals: number[], end = "2026M11") => vals.map((v, i) => ({ p: `${+end.slice(0, 4) - (vals.length - 1 - i)}${end.slice(4)}`, v }));

describe("Sådan går det", () => {
  it("giver overskrift, tekst og et punkt pr. område ud fra rigtige tal", () => {
    const s = macroSummary(lines())!;
    expect(s.points.map((p) => p.id)).toEqual(["prices", "rates", "jobs", "growth", "wallet", "housing", "markets", "stress"]);
    for (const p of s.points) expect(p.text).not.toMatch(/NaN|undefined/);
    expect(s.text.length).toBeGreaterThan(20);
  });
  it("høj inflation og stigende ledighed = under pres", () => {
    const s = macroSummary(lines({ cpi: ser([2, 7]), unemp: ser([2.5, 4]), gdp: [{ p: "2026K3", v: -0.5 }] }))!;
    expect(s.tone).toBe("bad");
    expect(s.points.find((p) => p.id === "prices")!.tone).toBe("bad");
    expect(s.points.find((p) => p.id === "jobs")!.tone).toBe("bad");
  });
  it("for få tal = ingen vurdering", () => {
    expect(macroSummary(macroLines({ fetchedAt: "", series: {}, failed: [] }))).toBeNull();
  });
});
