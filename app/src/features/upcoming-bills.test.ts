import { describe, expect, it } from "vitest";
import type { FixedExpenseItem } from "@/types/finance";
import { upcomingBills } from "./upcoming-bills";

const f = (key: string, day: number, amount: number, extra: Partial<FixedExpenseItem> = {}): FixedExpenseItem =>
  ({ key, name: key.toUpperCase(), amount, cadence: "monthly", last_date: `2026-10-${String(day).padStart(2, "0")}`, day, ...extra });

describe("kommende regninger", () => {
  it("næste 30 dage, sorteret efter dato – betalte springes til næste måned", () => {
    const r = upcomingBills([f("netflix", 3, 129), f("husleje", 1, 9000), f("tryg", 20, 1800), f("fremleje", 5, -2000)], "2026-11-16",
      [{ id: "x", account_id: "a", date: "2026-11-03", amount: -129, text: "NETFLIX", counterparty: null, category_id: null, category_source: null }]);
    expect(r.map((b) => [b.key, b.date])).toEqual([["tryg", "2026-11-20"], ["husleje", "2026-12-01"], ["netflix", "2026-12-03"]]);
  });
});
