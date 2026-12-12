/**
 * Beregnede værdier (selectors) – rene funktioner, der kobler data fra repositoryet til beregningsmotoren.
 * Bruges af finance-store med useMemo, men kan også testes direkte.
 */
import type { Category, FixedExpenseItem, HealthScoreResult, IsoDate, Transaction, YearMonth } from "@/types/finance";
import type { UserData } from "@/services";
import {
  available, detectFixedExpenses, expandSplits, forecastNextMonth, makeClassifier, manualToTransactions,
  elapsedFraction, monthBudget, monthOf, shiftMonth, sumOut, totals, type AvailableResult,
  type Classifier, type ForecastResult,
} from "@/lib/finance-engine";
import { periodRange, type Filters, type PeriodSelection } from "./finance-state";
import { buildInsights, type Insight } from "./insights";
import { scoreFor, type ScoreCtx } from "./score";
import { spreadBills, spreadTransactions, type SpreadBill } from "./bill-spread";

export interface BudgetStatus {
  category: Category; spent: number; budget: number; ratio: number;
  /** Årsbudget: hele kalenderåret (januar → periodens slutning), `elapsed` = hvor langt året er gået. */
  year?: number; elapsed?: number;
}
export interface FinanceDerived {
  classifier: Classifier;
  salaryCategoryId: string | null;
  /** Alle posteringer til beregning (indtastede beløb med, opdelte foldet ud). */
  calcTxs: Transaction[];
  /** Posteringer til listen i den valgte periode efter filtre (originaler, ikke foldet ud), nyeste først. */
  listTxs: Transaction[];
  periodTotals: ReturnType<typeof totals>;
  /** Beregningsposteringer i den valgte periode (fordelte regninger med). */
  periodCalc: Transaction[];
  fixedExpenses: FixedExpenseItem[];
  /** Disponibelt beløb – kun for den igangværende måned. */
  available: AvailableResult | null;
  budgets: BudgetStatus[];
  overBudget: BudgetStatus[];
  score: HealthScoreResult;
  forecast: ForecastResult | null;
  /** Første måned, der er sprunget over i prognosen, fordi data kun dækker en del af den. */
  forecastSkipped: YearMonth | null;
  uncategorizedCount: number;
  insights: Insight[];
  /** Måneder med data, nyeste først. */
  monthsWithData: YearMonth[];
  /** Beregningsposteringer i en måned. */
  monthTxs: (m: YearMonth) => Transaction[];
  /** Op til n måneder med data før m (nyeste først). */
  prevMonths: (m: YearMonth, n: number) => YearMonth[];
  /** Regninger fordelt over månederne i budgettet. */
  spreadBills: SpreadBill[];
  /** Posteringer før fordeling af regninger (til forslag og oprydning). */
  rawTxs: Transaction[];
  /** Faste udgifter ud fra de rigtige betalinger (kvartal/år som de trækkes) – til regninger på vej, abonnementer og lønningsdag. */
  realFixed: FixedExpenseItem[];
  /** Månedens rigtige posteringer (før fordeling). */
  rawMonthTxs: (m: YearMonth) => Transaction[];
  /** Til scoreFor() for andre måneder (fx månedsrapporten). */
  scoreCtx: ScoreCtx;
}

/** Sortering af posteringslisten. Beløb sorteres efter størrelse (uanset om det er ud eller ind); ens beløb → nyeste først. */
export function txSorter(sort: Filters["sort"] = "date-desc"): (a: Transaction, b: Transaction) => number {
  const byDate = (a: Transaction, b: Transaction) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
  switch (sort) {
    case "date-asc": return (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
    case "amount-desc": return (a, b) => Math.abs(b.amount) - Math.abs(a.amount) || byDate(a, b);
    case "amount-asc": return (a, b) => Math.abs(a.amount) - Math.abs(b.amount) || byDate(a, b);
    default: return byDate;
  }
}

export function deriveFinance(data: UserData, period: PeriodSelection, filters: Filters, today: IsoDate, ownSalary: number | null = null): FinanceDerived {
  const c = makeClassifier(data.categories, data.rules);
  const salary = data.categories.find((x) => /^løn$/i.test(x.name.trim()));
  const salaryCategoryId = salary?.id ?? null;
  const manual = manualToTransactions(data.manualEntries, salaryCategoryId);
  const base = [...data.transactions, ...manual];
  // Posteringer du har valgt ikke at tælle med (fx dubletter) – vises stadig i listen
  const ignored = new Set(data.prefs?.ignoredTx ?? []);
  const rawTxs = expandSplits(ignored.size ? base.filter((t) => !ignored.has(t.id)) : base, data.splits);
  // Kvartals-/halvårs-/årsregninger fordeles over månederne overalt (kun Posteringer-listen viser den rigtige betaling)
  const calcTxs = spreadTransactions(rawTxs, c, data.billCadences ?? {}, monthOf(today));

  // Opslag pr. måned
  const byMonth = new Map<string, Transaction[]>();
  for (const t of calcTxs) { const m = monthOf(t.date); (byMonth.get(m) ?? byMonth.set(m, []).get(m)!).push(t); }
  const monthTxs = (m: YearMonth) => byMonth.get(m) ?? [];
  const thisMonth = monthOf(today);
  const monthsWithData = [...byMonth.keys()].sort().reverse();
  const prevMonths = (m: YearMonth, n: number) => monthsWithData.filter((x) => x < m).slice(0, n);

  // Den valgte periode
  const range = periodRange(period);
  const periodCalc = calcTxs.filter((t) => t.date >= range.from && t.date <= range.to);
  const periodTotals = totals(periodCalc, c);

  // Listen (originaler + indtastede) med filtre
  const q = filters.search.trim().toLowerCase();
  const from = filters.dateFrom || null, to = filters.dateTo || null;
  const listTxs = base.filter((t) => {
    if (from || to) { if ((from && t.date < from) || (to && t.date > to)) return false; }
    else if (!q && (t.date < range.from || t.date > range.to)) return false;   // søgning gælder alle perioder
    if (q && !`${t.text} ${t.counterparty ?? ""} ${t.notes ?? ""}`.toLowerCase().includes(q) && !String(Math.abs(t.amount)).includes(q)) return false;
    if (filters.categoryId && String(c.effCat(t) ?? "none") !== filters.categoryId) return false;
    switch (filters.kind) {
      case "expense": return t.amount < 0;
      case "income": return t.amount > 0;
      case "uncategorized": return !c.effCat(t);
      case "oneoff": return c.kindOf(t) === "oneoff";
      default: return true;
    }
  }).sort(txSorter(filters.sort));

  // Faste udgifter og disponibelt (igangværende måned)
  const fixedExpenses = detectFixedExpenses(calcTxs, thisMonth, c, { cats: data.prefs?.fixedCats, off: data.prefs?.fixedOff });
  const realFixed = data.billCadences && Object.keys(data.billCadences).length
    ? detectFixedExpenses(rawTxs, thisMonth, c, { cats: data.prefs?.fixedCats, off: data.prefs?.fixedOff }) : fixedExpenses;
  const rawMonthTxs = (m: YearMonth) => (rawTxs === calcTxs ? monthTxs(m) : rawTxs.filter((t) => t.date.startsWith(m)));
  const isCurrent = period.gran === "month" && period.key === thisMonth;
  const prev3 = prevMonths(thisMonth, 3);
  const avail = isCurrent ? available({ monthTxs: monthTxs(thisMonth), previousIncomes: prev3.map((m) => totals(monthTxs(m), c).inc), recurring: fixedExpenses, classifier: c, today }) : null;

  // Budgetter i perioden (fordelte regninger er allerede delt ud på månederne i calcTxs)
  const spread = spreadBills(rawTxs, c, data.billCadences ?? {});
  const spentIn = (cat: Category, months: YearMonth[]) => sumOut(months.flatMap(monthTxs).filter((t) => String(c.effCat(t)) === cat.id), c);
  const budgets: BudgetStatus[] = data.categories.filter((x) => x.kind === "expense" && x.monthly_budget > 0).map((cat) => {
    if (cat.budget_year) {
      const y = +range.to.slice(0, 4), end = [range.to.slice(0, 7), thisMonth].sort()[0]!;
      const months: YearMonth[] = []; for (let m = `${y}-01`; m <= end; m = shiftMonth(m, 1)) months.push(m);
      const spent = spentIn(cat, months), budget = cat.monthly_budget;
      const cy = +thisMonth.slice(0, 4);
      const elapsed = y < cy ? 1 : y > cy ? 0 : end < thisMonth ? months.length / 12 : (months.length - 1 + elapsedFraction(thisMonth, today)) / 12;
      return { category: cat, spent, budget, ratio: spent / budget, year: y, elapsed };
    }
    const budget = range.months.reduce((s, m) => s + monthBudget(cat, m, (q2) => spentIn(cat, [q2])), 0);
    const spent = spentIn(cat, range.months);
    return { category: cat, spent, budget, ratio: budget ? spent / budget : 0 };
  }).sort((a, b) => b.ratio - a.ratio);
  const overBudget = budgets.filter((b) => b.spent > b.budget);

  // Sundhedsscore for den valgte måned (ved år: den igangværende)
  const scoreCtx = { c, categories: data.categories, monthTxs, prevMonths, fixedExpenses, today, budgetSpent: (cat: Category, m: YearMonth) => spentIn(cat, [m]) };
  const score = scoreFor(period.gran === "month" ? period.key : thisMonth, scoreCtx);

  // Den første måned med data er ofte kun halv (banken giver begrænset historik) – den springes over i prognosen
  const first = calcTxs.reduce((m, t) => (t.date < m ? t.date : m), "9999");
  const partialFirst = +first.slice(8, 10) > 7 ? monthOf(first) : null;
  const prev7 = prevMonths(thisMonth, 7), forecastSkipped = partialFirst && prev7.length > 1 && prev7.includes(partialFirst) ? partialFirst : null;
  const forecast = forecastNextMonth({ previousMonths: prev7.filter((m) => m !== forecastSkipped).slice(0, 6), monthTxs, varMethod: data.prefs?.forecastVar, recurring: fixedExpenses, salaryCategoryId,
    classifier: c, nextMonth: shiftMonth(thisMonth, 1), ownSalary });

  const uncategorizedCount = base.filter((t) => t.date >= range.from && t.date <= range.to && !c.effCat(t)).length;
  const insights = buildInsights({ classifier: c, categories: data.categories, monthTxs, today, period, budgets, fixedExpenses, uncategorizedCount });
  return {
    insights, classifier: c, salaryCategoryId, calcTxs, listTxs, periodTotals, periodCalc, fixedExpenses, available: avail, budgets, overBudget, score, forecast, forecastSkipped,
    uncategorizedCount, monthsWithData, monthTxs, prevMonths, scoreCtx, spreadBills: spread.bills, rawTxs, realFixed, rawMonthTxs,
  };
}
