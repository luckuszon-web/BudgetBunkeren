/** Forslag til budget ud fra, hvad du plejer at bruge (snit af de seneste hele måneder). */
import type { YearMonth } from "@/types/finance";
import { sumOut, type Classifier } from "@/lib/finance-engine";
import type { Transaction } from "@/types/finance";
import type { BudgetPeriod } from "@/components/ui/BudgetPeriodField";

export interface SuggestCtx { monthTxs: (m: YearMonth) => Transaction[]; prevMonths: (m: YearMonth, n: number) => YearMonth[]; classifier: Classifier }

/** Pænt rundet op: til nærmeste 50 under 1.000 kr., ellers nærmeste 100. */
const roundUp = (v: number) => (v <= 0 ? 0 : Math.ceil(v / (v < 1000 ? 50 : 100)) * (v < 1000 ? 50 : 100));

/** Snit pr. måned for kategorien (seneste 3 hele måneder – 12 for årsbudget) → beløb for perioden. `null` = ingen historik. */
export function suggestBudget(catId: string, period: BudgetPeriod, x: SuggestCtx, thisMonth: YearMonth): { amount: number; months: number } | null {
  const months = x.prevMonths(thisMonth, period === "year" ? 12 : 3);
  if (!months.length) return null;
  const c = x.classifier;
  const total = months.reduce((s, m) => s + sumOut(x.monthTxs(m).filter((t) => String(c.effCat(t)) === catId), c), 0);
  const perMonth = total / months.length;
  if (perMonth <= 0) return null;
  const amount = period === "year" ? perMonth * 12 : period === "week" ? (perMonth * 7) / 30.44 : perMonth;
  return { amount: roundUp(amount), months: months.length };
}
