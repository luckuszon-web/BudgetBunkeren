import { describe, expect, it } from "vitest";
import { makeClassifier } from "@/lib/finance-engine";
import type { Category, Transaction } from "@/types/finance";
import { suggestBudget } from "./budget-suggest";

const CATS: Category[] = [{ id: "1", name: "Mad", kind: "expense", monthly_budget: 0 }];
const tx = (date: string, amount: number): Transaction => ({ id: date, account_id: "a", date, amount, text: "Netto", counterparty: null, category_id: "1", category_source: "manual" });
const byMonth: Record<string, Transaction[]> = { "2026-10": [tx("2026-10-05", -3100)], "2026-09": [tx("2026-09-05", -2900)], "2026-08": [tx("2026-08-05", -3000)] };
const ctx = { monthTxs: (m: string) => byMonth[m] ?? [], prevMonths: () => ["2026-10", "2026-09", "2026-08"], classifier: makeClassifier(CATS) };

describe("budgetforslag", () => {
  it("snit af 3 måneder, rundet op", () => expect(suggestBudget("1", "month", ctx, "2026-11")).toEqual({ amount: 3000, months: 3 }));
  it("pr. uge og pr. år", () => {
    expect(suggestBudget("1", "week", ctx, "2026-11")!.amount).toBe(700);
    expect(suggestBudget("1", "year", ctx, "2026-11")!.amount).toBe(36000);
  });
  it("ingen historik → intet forslag", () => expect(suggestBudget("9", "month", ctx, "2026-11")).toBeNull());
});
