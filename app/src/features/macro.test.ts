import { describe, expect, it, vi } from "vitest";
import { createMacroRepository, MACRO_IDS, parseBulk } from "@/services/macro-repository";
import type { MacroData } from "@/services/macro-repository";
import { macroLines, multiplier, periodLabel, realRate, shiftPeriod, yearChange, yoy } from "./macro";
import { CHAIN } from "./macro-chain";
import { personalCards } from "./macro-personal";
import fixture from "./__tests__/macro-fixture.json";

const data = fixture as unknown as MacroData;

describe("Samfundsøkonomi – tal", () => {
  it("læser statistikbankens BULK-format (komma, '..', uordnet)", () => {
    const t = "A;TID;INDHOLD\nx;2026M11;2,30\nx;2026M10;2,20\nx;2026M09;..\n";
    expect(parseBulk(t)).toEqual([{ p: "2026M10", v: 2.2 }, { p: "2026M11", v: 2.3 }]);
  });
  it("perioder, vækst, realrente og multiplikator", () => {
    expect(shiftPeriod("2026M01", -1)).toBe("2025M12");
    expect(shiftPeriod("2026K1", -4)).toBe("2025K1");
    expect(periodLabel("2026K3")).toBe("3. kv. 26");
    expect(yoy([{ p: "2025M10", v: 100 }, { p: "2026M10", v: 110 }])).toEqual([{ p: "2026M10", v: expect.closeTo(10, 6) }]);
    expect(realRate([{ p: "2026M11", v: 4.25 }], [{ p: "2026M11", v: 3 }])[0]!.v).toBeCloseTo(1.2136, 3);
    expect(realRate([{ p: "2026K3", v: 3.3 }], [{ p: "2026M09", v: 2.2 }])[0]!.v).toBeCloseTo(1.076, 2);
    expect(multiplier([{ p: "2026M10", v: 1715125 }], [{ p: "2026M10", v: 382.8 }])[0]!.v).toBeCloseTo(4.48, 2);
    expect(yearChange([{ p: "2025M11", v: 1.6 }, { p: "2026M11", v: 2.1 }])).toBeCloseTo(0.5);
  });
  it("hvert led i kæden har en status ud fra rigtige tal", () => {
    const l = macroLines(data);
    for (const s of CHAIN) { const t = s.status(l); expect(t.length).toBeGreaterThan(20); expect(t).not.toMatch(/NaN|undefined/); }
  });
  it("personlige kort: gæld, opsparing, bolig og løn", () => {
    const l = macroLines(data);
    const cards = personalCards(l, { salaryGrowth: 5, assets: [
      { id: "1", name: "Boliglån", kind: "mortgage", value: 2_000_000 }, { id: "2", name: "Konto", kind: "cash", value: 100_000 }, { id: "3", name: "Lejlighed", kind: "property", value: 3_000_000 },
    ] });
    expect(cards.map((c) => c.id)).toEqual(["salary", "debt", "savings", "home"]);
    expect(cards[1]!.text).toContain("1.667 kr.");   // 2 mio. × 1 % / 12
    expect(personalCards(l, { salaryGrowth: null, assets: null }).every((c) => c.missing)).toBe(true);
  });
});

describe("Samfundsøkonomi – hentning", () => {
  it("henter alle tabeller, gemmer på enheden og bruger det gemte i 6 timer", async () => {
    const store = new Map<string, string>(), storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const f = vi.fn(async () => new Response("A;TID;INDHOLD\nx;2026M11;2,3\n"));
    let now = Date.parse("2026-11-16T08:00:00Z");
    const repo = createMacroRepository(f as never, storage, () => now);
    const d = await repo.load();
    expect(f).toHaveBeenCalledTimes(MACRO_IDS.length);
    expect(String((f.mock.calls[0] as unknown as [string])[0])).toContain("api.statbank.dk/v1/data/");
    expect(d.series.cpi).toEqual([{ p: "2026M11", v: 2.3 }]);
    now += 3600e3; await repo.load(); expect(f).toHaveBeenCalledTimes(MACRO_IDS.length);
    // Offline: beholder de gemte tal
    const off = createMacroRepository((async () => { throw new Error("offline"); }) as never, storage, () => now + 7 * 3600e3);
    expect((await off.load()).series.cpi).toEqual([{ p: "2026M11", v: 2.3 }]);
  });
});
