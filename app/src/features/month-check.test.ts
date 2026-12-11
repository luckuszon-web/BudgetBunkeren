import { describe, expect, it } from "vitest";
import type { Category, Transaction } from "@/types/finance";
import { makeClassifier, sumOut } from "@/lib/finance-engine";
import { buildMonthCheck, monthToCheck } from "./month-check";

const cats: Category[] = [
  { id: "1", name: "Mad", kind: "expense", monthly_budget: 3000 },
  { id: "2", name: "Løn", kind: "income", monthly_budget: 0 },
  { id: "3", name: "Tøj", kind: "expense", monthly_budget: 1000 },
] as Category[];
const tx = (id: string, date: string, amount: number, category_id: string | null): Transaction =>
  ({ id, account_id: "a", date, amount, text: id, counterparty: null, category_id, category_source: category_id ? "manual" : null });
const txs = [tx("l", "2026-10-25", 20000, "2"), tx("m", "2026-10-05", -3500, "1"), tx("t", "2026-10-06", -400, "3"), tx("x", "2026-10-07", -100, null), tx("p", "2026-09-07", -500, "1")];

describe("månedens tjek", () => {
  it("vælger forrige måned, til den er tjekket", () => {
    expect(monthToCheck("2026-11-16", [], ["2026-11", "2026-10"])).toBe("2026-10");
    expect(monthToCheck("2026-11-16", ["2026-10"], ["2026-11", "2026-10"])).toBeNull();
    expect(monthToCheck("2026-11-16", [], ["2026-11"])).toBeNull();
  });
  it("finder manglende kategori, overskredne budgetter og resultat", () => {
    const c = makeClassifier(cats, []);
    const monthTxs = (m: string) => txs.filter((t) => t.date.startsWith(m));
    const r = buildMonthCheck("2026-10", { c, categories: cats, monthTxs, budgetSpent: (k, m) => sumOut(monthTxs(m).filter((t) => t.category_id === k.id), c) });
    expect(r.uncategorized).toBe(1);
    expect(r.over.map((o) => [o.category.name, o.spent])).toEqual([["Mad", 3500]]);
    expect(r.inc).toBe(20000);
    expect(r.left).toBe(20000 - 4000);
    expect(r.prevLeft).toBe(-500);
  });
});
