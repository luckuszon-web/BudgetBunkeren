import { describe, expect, it, vi } from "vitest";
import { createMacroRepository, FRED_IDS, MACRO_IDS, parseBulk, parseEcbCsv, stepsToMonthly } from "@/services/macro-repository";
import { fredFrom, parseFredCsv } from "../../../supabase/functions/_shared/fred";
import type { MacroData } from "@/services/macro-repository";
import { diff, dkkPerUsd, macroLines, multiplier, periodLabel, realRate, shiftPeriod, yearChange, yoy } from "./macro";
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
  it("læser ECB's og FRED's CSV og gør rentebeslutninger til månedstal", () => {
    const ecb = "KEY,FREQ,TIME_PERIOD,OBS_VALUE\nX,M,2026-11,3.7\nX,M,2026-10,\nX,M,2026-09,2.1\n";
    expect(parseEcbCsv(ecb)).toEqual([{ date: "2026-09", v: 2.1 }, { date: "2026-11", v: 3.7 }]);
    const steps = [{ date: "2025-06-11", v: 2 }, { date: "2026-06-17", v: 2.25 }, { date: "2026-09-16", v: 2.5 }];
    expect(stepsToMonthly(steps, new Date("2026-11-16"), 6)).toEqual([
      { p: "2026M06", v: 2.25 }, { p: "2026M07", v: 2.25 }, { p: "2026M08", v: 2.25 }, { p: "2026M09", v: 2.5 }, { p: "2026M10", v: 2.5 }, { p: "2026M11", v: 2.5 },
    ]);
    expect(parseFredCsv("observation_date,SP500\n2026-12-01,\n2026-11-01,7390.20\n2026-10-01,.\n")).toEqual([{ p: "2026M11", v: 7390.2 }]);
    expect(fredFrom(new Date("2026-11-16"))).toBe("2021-10-01");
    expect(diff([{ p: "2026M11", v: 2.1 }], [{ p: "2026M11", v: 2.5 }])[0]!.v).toBeCloseTo(-0.4);
    expect(dkkPerUsd([{ p: "2026M11", v: 747.46 }], [{ p: "2026M11", v: 1.1064 }])[0]!.v).toBeCloseTo(6.756, 2);
  });
  it("hvert led i kæden har en status ud fra rigtige tal – også uden de amerikanske tal", () => {
    const l = macroLines(data);
    for (const s of CHAIN) { const t = s.status(l); expect(t.length).toBeGreaterThan(20); expect(t).not.toMatch(/NaN|undefined/); }
    expect(CHAIN[0]!.status(l)).toContain("I USA");
    const noUs = macroLines({ ...data, series: Object.fromEntries(Object.entries(data.series).filter(([k]) => !FRED_IDS.includes(k as never))) });
    for (const s of CHAIN) expect(s.status(noUs)).not.toMatch(/NaN|undefined|(er|koster|og|på) –/);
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
    const f = vi.fn(async (url: string) => new Response(url.includes("statbank") ? "A;TID;INDHOLD\nx;2026M11;2,3\n" : "TIME_PERIOD,OBS_VALUE\n2026-11,3.7\n"));
    const remote = vi.fn(async () => ({ series: { fedRate: [{ p: "2026M11", v: 3.88 }] } }));
    let now = Date.parse("2026-11-16T08:00:00Z");
    const repo = createMacroRepository(f as never, storage, () => now, remote);
    const d = await repo.load();
    const browser = MACRO_IDS.length - FRED_IDS.length;
    expect(f).toHaveBeenCalledTimes(browser);
    expect(String((f.mock.calls[0] as unknown as [string])[0])).toContain("api.statbank.dk/v1/data/");
    expect(f.mock.calls.some(([u]) => String(u).startsWith("https://data-api.ecb.europa.eu/service/data/HICP/"))).toBe(true);
    expect(d.series.cpi).toEqual([{ p: "2026M11", v: 2.3 }]);
    expect(d.series.euCpi).toEqual([{ p: "2026M11", v: 3.7 }]);
    expect(d.series.ecbRate).toEqual([{ p: "2026M11", v: 3.7 }]);   // rentebeslutning → månedstal
    expect(d.series.fedRate).toEqual([{ p: "2026M11", v: 3.88 }]);
    expect(d.failed).toEqual(FRED_IDS.filter((x) => x !== "fedRate"));
    now += 3600e3; await repo.load(); expect(f).toHaveBeenCalledTimes(browser);
    // Offline: beholder de gemte tal
    const off = createMacroRepository((async () => { throw new Error("offline"); }) as never, storage, () => now + 7 * 3600e3);
    expect((await off.load()).series.cpi).toEqual([{ p: "2026M11", v: 2.3 }]);
  });
});
