import { describe, expect, it } from "vitest";
import { parseReports, reportInput, reportMessage } from "../../../supabase/functions/_shared/stock-report.ts";

const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10));

describe("ugentlig aktierapport", () => {
  it("bygger et kort, offentligt datagrundlag", () => {
    const c = Array.from({ length: 260 }, (_, i) => 100 + i * 0.1); c[c.length - 1] = 90;
    const x = reportInput("NOVO-B.CO", "Novo", "DKK", { c, d: days(260) }, [{ date: "2026-11-10", title: "Profitvarsel", impact: "negativ" }], "Seneste kvartal til 2026-09-30");
    expect(x).toMatchObject({ symbol: "NOVO-B.CO", navn: "Novo", kurs: 90, nyheder: [{ titel: "Profitvarsel", vurdering: "negativ" }], regnskab: "Seneste kvartal til 2026-09-30" });
    expect(x.uge_pct).toBeLessThan(0);
    expect(x.fra_52u_top_pct).toBeLessThan(-10);
    expect(x.teknisk_score).toBeTypeOf("number");
  });
  it("læser AI-svaret og dropper ugyldige", () => {
    const r = parseReports('Her: {"A": {"level":"kritisk","headline":"Profitvarsel","text":"Sænket guidance.","points":["-12 %", 5]}, "B": {"level":"mærkelig","headline":"Rolig uge"}, "C": {"level":"ok"}}', ["A", "B", "C", "D"], "2026-11-14");
    expect(r.get("A")).toEqual({ date: "2026-11-14", level: "kritisk", headline: "Profitvarsel", text: "Sænket guidance.", points: ["-12 %"] });
    expect(r.get("B")?.level).toBe("ok");
    expect(r.has("C")).toBe(false);
    expect(parseReports("ikke json", ["A"], "x").size).toBe(0);
  });
  it("besked kun ved kritisk", () => {
    const rep = (level: "ok" | "obs" | "kritisk", headline: string) => ({ date: "d", level, headline, text: "t", points: [] });
    expect(reportMessage([{ name: "A", report: rep("obs", "x") }])).toBeNull();
    expect(reportMessage([{ name: "A", report: rep("kritisk", "Profitvarsel") }])?.title).toBe("A: Profitvarsel");
    expect(reportMessage([{ name: "A", report: rep("kritisk", "x") }, { name: "B", report: rep("kritisk", "y") }])?.title).toBe("2 af dine aktier kræver opmærksomhed");
  });
});
