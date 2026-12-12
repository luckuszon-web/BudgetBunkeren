import { describe, expect, it } from "vitest";
import { categoryParts, groupTotals, matchTransaction, ReceiptReadSchema, type ReceiptScan } from "./receipt-scan";
import type { Transaction } from "@/types/finance";

const tx = (id: string, date: string, amount: number): Transaction => ({ id, date, amount, text: "Netto" });

describe("kvitteringsscanning", () => {
  it("renser AI-svaret: ukendt gruppe → Andet, forkert dato → tom", () => {
    const r = ReceiptReadSchema.parse({ store: "Netto", date: "5/11", total: "99.5", items: [{ name: "Æg", amount: 30, group: "Hemmeligt", category_id: "" }] });
    expect(r).toEqual({ store: "Netto", date: "", total: 99.5, items: [{ name: "Æg", amount: 30, group: "Andet", category_id: null }] });
  });
  it("finder posteringen med samme beløb tæt på datoen", () => {
    const txs = [tx("a", "2026-11-01", -150), tx("b", "2026-11-06", -150), tx("c", "2026-11-20", -150), tx("d", "2026-11-06", -151.5)];
    const r = { store: "Netto", date: "2026-11-05", total: 150, items: [] };
    expect(matchTransaction(r, txs)?.id).toBe("b");
    expect(matchTransaction({ ...r, total: 151 }, txs)?.id).toBe("b");   // ±1 kr., nærmeste dato
    expect(matchTransaction({ ...r, total: 300 }, txs)).toBeNull();
    expect(matchTransaction(r, txs, new Set(["b", "d"]))).toBeNull();
  });
  it("fordeler på kategorier, så delene giver præcis posteringens beløb (rabat fordeles)", () => {
    const parts = categoryParts([
      { name: "Mælk", amount: 60, group: "Mejeri og æg", category_id: "1" },
      { name: "Sæbe", amount: 40, group: "Husholdning", category_id: "5" },
      { name: "Pose", amount: 5, group: "Andet", category_id: null },
    ], -100);
    expect(parts.map((p) => p.category_id)).toEqual(["1", "5"]);
    expect(parts.reduce((s, p) => s + p.amount, 0)).toBeCloseTo(-100, 2);
    expect(parts[1]!.amount).toBeCloseTo(-38.1, 1);
    expect(categoryParts([{ name: "X", amount: 5, group: "Andet", category_id: null }], -5)).toEqual([]);
  });
  it("Hvad går pengene til: summer pr. varegruppe i perioden", () => {
    const scan = (date: string, items: ReceiptScan["items"]): ReceiptScan => ({ id: date, tx_id: null, store: "Netto", date, total: 0, items, created: `${date}T10:00:00Z` });
    const s = groupTotals([
      scan("2026-11-02", [{ name: "Chips", amount: 30, group: "Slik og snacks", category_id: null }, { name: "Mælk", amount: 10, group: "Mejeri og æg", category_id: null }]),
      scan("2026-11-09", [{ name: "Chips", amount: 30, group: "Slik og snacks", category_id: null }]),
      scan("2026-10-01", [{ name: "Vin", amount: 99, group: "Alkohol", category_id: null }]),
    ], "2026-11-01", "2026-11-30");
    expect(s.count).toBe(2);
    expect(s.total).toBe(70);
    expect(s.groups[0]).toMatchObject({ group: "Slik og snacks", amount: 60, items: [{ name: "Chips", amount: 60, count: 2 }] });
    expect(s.groups[0]!.share).toBeCloseTo(60 / 70);
  });
});
