import { describe, expect, it } from "vitest";
import { billAlerts, type Row } from "../../../supabase/functions/_shared/bills-watch";

const r = (id: string, booking_date: string, amount: number, description: string): Row => ({ id, booking_date, amount, description, counterparty: null });
const netflix = [r("n1", "2026-08-03", -129, "NETFLIX.COM"), r("n2", "2026-09-03", -129, "NETFLIX.COM"), r("n3", "2026-10-03", -129, "NETFLIX.COM")];

describe("vagt over faste regninger (server)", () => {
  it("prisstigning på en månedlig regning", () => {
    const h = [...netflix, r("n4", "2026-11-03", -149, "NETFLIX.COM")];
    const a = billAlerts(h, new Set(["n4"]), "2026-11-04", new Set());
    expect(a.map((x) => x.title)).toEqual(["NETFLIX.COM er steget"]);
    expect(a[0]!.body).toContain("129 kr. → 149 kr.");
    expect(billAlerts(h, new Set(["n4"]), "2026-11-04", new Set([a[0]!.key]))).toEqual([]);
  });
  it("nyt fast træk efter to måneder i træk", () => {
    const h = [r("v1", "2026-10-12", -99, "VIAPLAY"), r("v2", "2026-11-12", -99, "VIAPLAY")];
    expect(billAlerts(h, new Set(["v2"]), "2026-11-13", new Set()).map((x) => x.title)).toEqual(["Nyt fast træk?"]);
    expect(billAlerts(h, new Set(), "2026-11-13", new Set())).toEqual([]);
  });
  it("regning der udebliver – men ikke før tid og ikke for altid", () => {
    expect(billAlerts(netflix, new Set(), "2026-11-10", new Set()).map((x) => x.title)).toEqual([]);
    expect(billAlerts(netflix, new Set(), "2026-11-14", new Set()).map((x) => x.title)).toEqual(["Mangler en regning?"]);
    expect(billAlerts(netflix, new Set(), "2027-01-10", new Set())).toEqual([]);
  });
  it("tilfældige køb giver ingen beskeder", () => {
    const h = [r("a", "2026-09-01", -350, "Netto"), r("b", "2026-09-04", -120, "Netto"), r("c", "2026-10-20", -900, "Netto")];
    expect(billAlerts(h, new Set(["c"]), "2026-11-30", new Set())).toEqual([]);
  });
});
