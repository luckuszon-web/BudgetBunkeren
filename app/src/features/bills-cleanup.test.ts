import { describe, expect, it } from "vitest";
import type { Category, Transaction } from "@/types/finance";
import { makeClassifier } from "@/lib/finance-engine";
import { suggestCadences } from "./bill-suggest";
import { budgetAccount } from "./budget-account";
import { findDuplicates, findRefunds } from "./cleanup";

const cats = [{ id: "8", name: "Forsikring", kind: "expense", monthly_budget: 0 }, { id: "9", name: "Shopping", kind: "expense", monthly_budget: 0 },
  { id: "15", name: "Løn", kind: "income", monthly_budget: 0 }, { id: "16", name: "Anden indkomst", kind: "income", monthly_budget: 0 }] as Category[];
const c = makeClassifier(cats, []);
const tx = (id: string, date: string, amount: number, text: string, category_id: string | null = null, extra: Partial<Transaction> = {}): Transaction =>
  ({ id, account_id: "a", date, amount, text, counterparty: null, category_id, category_source: category_id ? "rule" : null, ...extra });

describe("forslag til fordeling", () => {
  const txs = [tx("1", "2026-02-10", -1500, "TRYG", "8"), tx("2", "2026-05-11", -1500, "TRYG", "8"), tx("3", "2026-08-10", -1550, "TRYG", "8"), tx("4", "2026-11-10", -1550, "TRYG", "8"),
    tx("5", "2026-01-05", -900, "Ejendomsskat", "8"), tx("6", "2026-07-05", -900, "Ejendomsskat", "8"),
    tx("7", "2026-10-01", -50, "Netto"), tx("8", "2026-11-01", -60, "Netto")];
  it("finder kvartal og halvår, ikke tilfældige køb", () => {
    expect(suggestCadences(txs, c, {}, "2026-12").map((s) => [s.key, s.cadence])).toEqual([["tryg", "quarterly"], ["ejendomsskat", "halfyear"]]);
  });
  it("springer markerede og afviste over", () => {
    expect(suggestCadences(txs, c, { tryg: "quarterly" }, "2026-12", ["ejendomsskat"])).toEqual([]);
  });
});

describe("budgetkonto", () => {
  it("månedligt beløb og hvad der bør stå nu", () => {
    const r = budgetAccount([{ key: "tryg", name: "Tryg", cadence: "quarterly", categoryId: "8", lastAmount: 1500, lastMonth: "2026-10", monthly: 500 },
      { key: "skat", name: "Ejendomsskat", cadence: "annual", categoryId: "8", lastAmount: 12000, lastMonth: "2026-03", monthly: 1000 }], "2026-12");
    expect(r.monthly).toBe(1500);
    expect(r.items.map((i) => [i.key, i.next, i.saved])).toEqual([["tryg", "2027-01", 1000], ["skat", "2027-03", 9000]]);
    expect(r.shouldHave).toBe(10000);
  });
});

describe("oprydning", () => {
  it("finder dubletter, men ikke når de er afvist", () => {
    const txs = [tx("a", "2026-11-03", -45, "Kaffe"), tx("b", "2026-11-03", -45, "Kaffe"), tx("c", "2026-11-03", -45, "Kaffe", null, { account_id: "z" })];
    const d = findDuplicates(txs, new Set());
    expect(d.map((x) => x.ids)).toEqual([["a", "b"]]);
    expect(findDuplicates(txs, new Set([d[0]!.id]))).toEqual([]);
    expect(findDuplicates(txs, new Set(["ign:b"]))).toEqual([]);
  });
  it("finder returvarer, men ikke løn eller dine egne valg", () => {
    const txs = [tx("k", "2026-10-20", -800, "ZALANDO SE", "9"), tx("r", "2026-11-02", 800, "ZALANDO SE"),
      tx("r2", "2026-11-05", 300, "ZALANDO SE", "16", { category_source: "manual" }), tx("l", "2026-11-25", 30000, "LØN", "15")];
    expect(findRefunds(txs, c, "15", new Set()).map((r) => [r.tx.id, r.purchase.id, r.categoryId])).toEqual([["r", "k", "9"]]);
    expect(findRefunds(txs, c, "15", new Set(["ref:r"]))).toEqual([]);
  });
});
