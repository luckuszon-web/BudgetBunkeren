/** Månedens tjek: kort gennemgang af sidste måned (mangler kategori → over budget → justér budgetter → resultat). */
import type { Category, IsoDate, Transaction, YearMonth } from "@/types/finance";
import { monthBudget, monthOf, shiftMonth, sumOut, totals, type Classifier } from "@/lib/finance-engine";

export interface MonthCheckCtx {
  c: Classifier; categories: readonly Category[]; monthTxs: (m: YearMonth) => readonly Transaction[];
  budgetSpent?: (cat: Category, m: YearMonth) => number;
}
export interface MonthCheck {
  month: YearMonth; uncategorized: number;
  over: { category: Category; spent: number; budget: number }[];
  inc: number; out: number; left: number; rate: number | null; prevLeft: number | null;
}

/** Måneden der skal tjekkes (forrige), eller null hvis den er tjekket/ingen data. */
export function monthToCheck(today: IsoDate, done: readonly string[], monthsWithData: readonly YearMonth[]): YearMonth | null {
  const m = shiftMonth(monthOf(today), -1);
  return !done.includes(m) && monthsWithData.includes(m) ? m : null;
}

const leftOf = (txs: readonly Transaction[], c: Classifier) => { const t = totals(txs, c); return { ...t, left: t.inc - t.out - t.oneoff }; };

export function buildMonthCheck(month: YearMonth, x: MonthCheckCtx): MonthCheck {
  const txs = x.monthTxs(month), c = x.c;
  const spentIn = x.budgetSpent ?? ((k: Category, m: YearMonth) => sumOut(x.monthTxs(m).filter((t) => String(c.effCat(t)) === k.id), c));
  const over = x.categories.filter((k) => k.kind === "expense" && k.monthly_budget > 0 && !k.budget_year).map((category) => {
    const spent = spentIn(category, month);
    return { category, spent, budget: monthBudget(category, month, (m) => spentIn(category, m)) };
  }).filter((o) => o.budget > 0 && o.spent > o.budget).sort((a, b) => b.spent - b.budget - (a.spent - a.budget));
  const t = leftOf(txs, c), prev = x.monthTxs(shiftMonth(month, -1));
  return { month, uncategorized: txs.filter((tx) => !c.effCat(tx)).length, over, inc: t.inc, out: t.out, left: t.left,
    rate: t.inc > 0 ? t.left / t.inc : null, prevLeft: prev.length ? leftOf(prev, c).left : null };
}
