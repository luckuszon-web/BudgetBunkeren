import { describe, expect, it } from "vitest";
import { createMacroRepository, houseUrls } from "@/services/macro-repository";
import { KEY_INFO, levelOf, rangeStats } from "./macro-key-info";

describe("nøgletal: forklaring og niveau", () => {
  it("højt/lavt/normalt ud fra det normale leje", () => {
    expect(levelOf(KEY_INFO.cpi!, 5)).toBe("high");
    expect(levelOf(KEY_INFO.cpi!, 2)).toBe("normal");
    expect(levelOf(KEY_INFO.cpi!, -0.5)).toBe("low");
    expect(levelOf(KEY_INFO.cpi!, null)).toBeNull();
    expect(rangeStats([{ p: "2026M01", v: 1 }, { p: "2026M02", v: 3 }])).toEqual({ min: 1, max: 3, avg: 2 });
  });
});

describe("boligpriser", () => {
  it("henter gennemsnitspris og stigning, gemmer og bruger gemte tal offline", async () => {
    expect(houseUrls("07", "2103").avg).toContain("EJEN77");
    const store = new Map<string, string>(), storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    let online = true, t = Date.parse("2026-11-16");
    const fetchFn = (async (url: string) => {
      if (!online) throw new Error("offline");
      const body = url.includes("EJEN77") ? "OMRÅDE;X;TID;INDHOLD\nFyn;a;2026K1;2039\nFyn;a;2026K2;1959" : "OMRÅDE;X;TID;INDHOLD\nFyn;a;2026K2;10,9";
      return new Response(body);
    }) as typeof fetch;
    const repo = createMacroRepository(fetchFn, storage, () => t);
    const d = await repo.house("07", "2103");
    expect(d.avg).toEqual([{ p: "2026K1", v: 2039000 }, { p: "2026K2", v: 1959000 }]);
    expect(d.yoy).toEqual([{ p: "2026K2", v: 10.9 }]);
    online = false; t += 48 * 3600e3;
    expect((await repo.house("07", "2103")).avg.length).toBe(2);
    await expect(repo.house("08", "2103")).rejects.toThrow(/kunne ikke hentes/);
  });
});
