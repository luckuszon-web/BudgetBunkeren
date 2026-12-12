import { describe, expect, it } from "vitest";
import { mergeHistory, needsFull, scanSummary, scanUniverse } from "../../../supabase/functions/_shared/stock-scan.ts";
import { volumeRatio } from "../../../supabase/functions/_shared/indicators.ts";
import { parseChart } from "../../../supabase/functions/_shared/yahoo.ts";
import { itemsFromScan, notCovered, rankItems } from "@/features/screen-items";
import { ScanRowSchema } from "@/services/stock-scan-repository";

const days = (n: number, end = "2026-12-11") => Array.from({ length: n }, (_, i) => new Date(Date.parse(end + "T00:00:00Z") - (n - 1 - i) * 864e5).toISOString().slice(0, 10));

describe("natlig scanning", () => {
  it("universet: ca. 700 aktier, ingen dubletter, C25 er 'dk'", () => {
    const u = scanUniverse();
    expect(u.length).toBeGreaterThan(650);
    expect(new Set(u.map((x) => x.symbol)).size).toBe(u.length);
    expect(u.find((x) => x.symbol === "NOVO-B.CO")!.region).toBe("dk");
    expect(u.find((x) => x.symbol === "AAPL")!.region).toBe("usa");
    expect(u.filter((x) => x.region === "sp500").length).toBeGreaterThan(400);
  });
  it("gemt historik + nye dage: nye tal vinder, højst 320 dage, volumen bevares", () => {
    const d = days(330), old = { d: d.slice(0, 325), c: d.slice(0, 325).map((_, i) => 100 + i), v: d.slice(0, 325).map(() => 1000) };
    const m = mergeHistory(old, { d: d.slice(320), c: d.slice(320).map(() => 999), v: d.slice(320).map(() => 5000) });
    expect(m.d).toHaveLength(320); expect(m.d.at(-1)).toBe("2026-12-11");
    expect(m.c.at(-1)).toBe(999); expect(m.c.at(-10)).toBe(999); expect(m.c.at(-11)).toBe(100 + 319);
    expect(m.v!.at(-1)).toBe(5000);
  });
  it("hent alt (2 år) kun når historikken mangler, er kort eller for gammel", () => {
    const h = { d: days(300), c: days(300).map(() => 1) };
    expect(needsFull(null, "2026-12-12")).toBe(true);
    expect(needsFull(h, "2026-12-12")).toBe(false);
    expect(needsFull(h, "2027-01-15")).toBe(true);
    expect(needsFull({ d: days(100), c: days(100).map(() => 1) }, "2026-12-12")).toBe(true);
  });
  it("sammendrag: score, trend, ændringer og volumen mod snit", () => {
    const n = 300, d = days(n), c = d.map((_, i) => 100 + i * 0.5), v = d.map((_, i) => (i === n - 1 ? 3000 : 1000));
    const s = scanSummary({ d, c, v }, c[n - 1]!);
    expect(s).toMatchObject({ trend: "op", bar: "2026-12-11", vol_ratio: 3 });
    expect(s.change1y).toBeGreaterThan(0.5);
    expect(s.score).toBeGreaterThan(40);
    expect(volumeRatio([1, 2, 3])).toBeNull();
  });
  it("parseChart tager volumen med", () => {
    const t = [1765443600, 1765530000];
    const ch = parseChart({ chart: { result: [{ meta: { symbol: "X", currency: "DKK", gmtoffset: 3600 }, timestamp: t, indicators: { quote: [{ close: [10, 11], volume: [500, null] }] } }] } });
    expect(ch!.v).toEqual([500, 0]);
  });
  it("appen: scannede rækker → resultater; manglende/gamle dækkes af en direkte hentning", () => {
    const rows = [
      ScanRowSchema.parse({ symbol: "A", name: "A A/S", currency: "DKK", price: 10, bar: "2026-12-11", score: 70, trend: "op", vol_ratio: 2 }),
      ScanRowSchema.parse({ symbol: "B", price: 5, bar: "2026-11-20", score: 90, trend: "ned" }),
    ];
    expect(notCovered(["A", "B", "C"], rows, "2026-12-12")).toEqual(["B", "C"]);
    expect(notCovered(["A"], null, "2026-12-12")).toEqual(["A"]);
    const items = rankItems([itemsFromScan(rows, [])]);
    expect(items.map((i) => [i.symbol, i.score.value, i.volRatio])).toEqual([["B", 90, null], ["A", 70, 2]]);
  });
});
