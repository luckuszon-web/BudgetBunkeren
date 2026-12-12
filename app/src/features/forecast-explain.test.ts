import { describe, expect, it } from "vitest";
import { forecastNextMonth, makeClassifier } from "@/lib/finance-engine";
import type { Category, Transaction } from "@/types/finance";
import { explainVariable } from "./forecast-explain";

const cats: Category[] = [
  { id: "1", name: "Dagligvarer", kind: "expense", monthly_budget: 0 }, { id: "3", name: "Husleje", kind: "expense", monthly_budget: 0 },
  { id: "5", name: "Fitness", kind: "expense", monthly_budget: 0 }, { id: "10", name: "Løn", kind: "income", monthly_budget: 0 },
];
let n = 0;
const tx = (date: string, amount: number, text: string, category_id: string | null, extra: Partial<Transaction> = {}): Transaction => ({ id: `t${n++}`, date, amount, text, category_id, ...extra });
const months = ["2026-11", "2026-10", "2026-09"];
const data = months.flatMap((m) => [tx(`${m}-01`, -8000, `Udlejer ${m}`, "3"), tx(`${m}-05`, -3000, "Netto", "1"), tx(`${m}-07`, -299, "Fitness World", "5"), tx(`${m}-28`, 30000, "Løn", "10")]);
data.push(tx("2026-10-12", -9000, "Elgiganten", "1"), tx("2026-11-20", -400, "Ukendt butik", null));
const c = makeClassifier(cats, []);
const monthTxs = (m: string) => data.filter((t) => t.date.startsWith(m));
const catFixed = [{ key: "kat:3", name: "Husleje", amount: 8000, cadence: "monthly" as const, category_id: "3", last_date: "2026-11-01" }];

describe("prognose: variabelt forbrug", () => {
  it("tæller ikke kategorier, du har gjort faste, med som variabelt forbrug", () => {
    const f = forecastNextMonth({ previousMonths: months, monthTxs, recurring: catFixed, salaryCategoryId: "10", classifier: c, nextMonth: "2026-12" })!;
    // 3 × (3.000 + 299) + 9.000 + 400 → snit
    expect(f.variable.avg).toBeCloseTo((3 * 3299 + 9000 + 400) / 3, 0);
    expect(f.variable.months.map((m) => m.month)).toEqual(months);
  });
  it("median ignorerer én skæv måned", () => {
    const f = forecastNextMonth({ previousMonths: months, monthTxs, recurring: catFixed, salaryCategoryId: "10", classifier: c, nextMonth: "2026-12", varMethod: "median" })!;
    expect(f.variable).toMatchObject({ method: "median", avg: 3699 });
  });
  it("finder årsagerne: skæv måned, stort køb, fast-lignende kategori og manglende kategori", () => {
    const f = explainVariable({ months, monthTxs, c, fixed: catFixed, categories: cats, fixedCats: ["3"] });
    expect(f.map((x) => x.kind)).toEqual(["outlier", "big", "fixedLike", "uncategorized"]);
    expect(f[0]).toMatchObject({ month: "2026-10" });
    expect(f.find((x) => x.kind === "big")).toMatchObject({ tx: { text: "Elgiganten" } });
    expect(f.find((x) => x.kind === "fixedLike")).toMatchObject({ category: { name: "Fitness" }, amount: 299 });
    expect(f.at(-1)).toMatchObject({ kind: "uncategorized", count: 1 });
  });
});
