import { describe, expect, it } from "vitest";
import type { Category, Transaction } from "@/types/finance";
import { catFixedKey, makeClassifier, totals } from "@/lib/finance-engine";
import { spreadTransactions } from "./bill-spread";
import { incomeExpense } from "./income-expense";

const cats = [{ id: "8", name: "Forsikring", kind: "expense", monthly_budget: 0 }, { id: "5", name: "Bolig", kind: "expense", monthly_budget: 0 }] as Category[];
const c = makeClassifier(cats, []);
const tx = (id: string, date: string, amount: number, text: string, category_id: string | null): Transaction =>
  ({ id, account_id: "a", date, amount, text, counterparty: null, category_id, category_source: "manual" });

describe("fordelte regninger overalt", () => {
  it("en halvårlig regning bliver til 6 lige dele fra betalingsmåneden – højst til i dag", () => {
    const out = spreadTransactions([tx("t", "2026-07-15", -1200, "TRYG FORSIKRING", "8")], c, { "tryg forsikring": "halfyear" }, "2026-11");
    expect(out.map((t) => [t.date, t.amount, t.spreadPart])).toEqual([
      ["2026-07-15", -200, "1/6"], ["2026-08-01", -200, "2/6"], ["2026-09-01", -200, "3/6"], ["2026-10-01", -200, "4/6"], ["2026-11-01", -200, "5/6"]]);
    expect(out.every((t) => t.spreadOf === "t")).toBe(true);
    expect(totals(out.filter((t) => t.date.startsWith("2026-10")), c).out).toBe(200);
  });
  it("gamle markeringer med månedsnavn i nøglen virker stadig", () => {
    const out = spreadTransactions([tx("t", "2026-01-10", -1200, "Ejendomsskat Januar 2026", "5")], c, { "ejendomsskat januar": "annual" }, "2026-03");
    expect(out.length).toBe(3);
    expect(out[0]!.amount).toBe(-100);
  });
  it("umarkerede posteringer er uændrede", () => {
    const t = tx("x", "2026-05-01", -50, "Netto", null);
    expect(spreadTransactions([t], c, { "tryg": "annual" }, "2026-12")).toEqual([t]);
  });
});

describe("indtægter og udgifter – faste udgifter med kategori-markering", () => {
  it("kategorier markeret som faste tæller med i 'faste udgifter'", () => {
    const txs = ["2026-08", "2026-09", "2026-10"].map((m, i) => tx(`r${i}`, `${m}-01`, -9800, `Leje ${i}`, "5"));
    const r = incomeExpense({ c, monthTxs: (m) => txs.filter((t) => t.date.startsWith(m)), prevMonths: () => ["2026-10", "2026-09", "2026-08"],
      fixedExpenses: [{ key: catFixedKey("5"), name: "Bolig", amount: 9800, cadence: "monthly", last_date: "2026-10-01" }], salaryCategoryId: null, today: "2026-11-16" }, 3);
    expect(r.median.fixed).toBe(9800);
  });
});
