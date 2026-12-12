import { describe, expect, it } from "vitest";
import { makeClassifier } from "@/lib/finance-engine";
import type { Category, Transaction } from "@/types/finance";
import { uncategorizedQueue } from "./uncategorized";

const CATS: Category[] = [
  { id: "1", name: "Dagligvarer", kind: "expense", monthly_budget: 0 }, { id: "2", name: "Restaurant", kind: "expense", monthly_budget: 0 },
  { id: "3", name: "Løn", kind: "income", monthly_budget: 0 },
];
const tx = (id: string, date: string, amount: number, text: string, category_id: string | null = null): Transaction =>
  ({ id, account_id: "a", date, amount, text, counterparty: null, category_id, category_source: category_id ? "manual" : null });

describe("posteringer uden kategori", () => {
  const txs = [
    tx("1", "2026-11-01", -200, "Netto 123", "1"), tx("2", "2026-11-02", -150, "Wolt", "2"), tx("3", "2026-11-03", -90, "Wolt", "2"),
    tx("4", "2026-11-10", -80, "Netto 456"), tx("5", "2026-11-12", -60, "Netto 789"), tx("6", "2026-11-14", 500, "Ukendt indbetaling"),
  ];
  const q = uncategorizedQueue(txs, makeClassifier(CATS), CATS);
  it("nyeste først, med antal lignende og forslag ud fra samme ord", () => {
    expect(q.map((p) => p.tx.id)).toEqual(["6", "5", "4"]);
    expect(q[1]).toMatchObject({ keyword: "netto", similar: 2 });
    expect(q[1]!.suggestions[0]).toBe("1");
    expect(q[1]!.suggestions).toEqual(["1", "2"]);
  });
  it("for brede ord (fx MobilePay fra …) laver ikke regel for alle", () => {
    const r = uncategorizedQueue([tx("7", "2026-11-15", 100, "MobilePay fra Anna"), tx("8", "2026-11-15", 50, "MobilePay fra Bo")], makeClassifier(CATS), CATS);
    expect(r.map((p) => [p.keyword, p.similar])).toEqual([["", 1], ["", 1]]);
  });
  it("indbetalinger får indtægtskategorier", () => expect(q[0]!.suggestions).toEqual(["3"]));
});
