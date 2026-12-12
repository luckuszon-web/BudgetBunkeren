/**
 * "Hvorfor dette tal?" for prognosens variable forbrug: viser de måneder, tallet bygger på, og finder typiske årsager
 * til et skævt tal – som brugeren selv kan rette (engangskøb, fast udgift, mangler kategori, skæv måned).
 */
import { fixedMatcher, median, recurringKey, type Classifier } from "@/lib/finance-engine";
import type { Category, FixedExpenseItem, Transaction, YearMonth } from "@/types/finance";

export type ExplainFinding =
  | { kind: "outlier"; month: YearMonth; amount: number; others: number }
  | { kind: "big"; tx: Transaction }
  | { kind: "fixedLike"; category: Category; amount: number }
  | { kind: "uncategorized"; count: number; amount: number };

export interface ExplainInput {
  months: readonly YearMonth[]; monthTxs: (m: YearMonth) => readonly Transaction[]; c: Classifier;
  fixed: readonly FixedExpenseItem[]; categories: readonly Category[]; fixedCats: readonly string[];
}

/** Årsager, mest betydningsfulde først. Kun variable udgifter (faste regninger, opsparing og engangskøb er allerede ude). */
export function explainVariable(i: ExplainInput): ExplainFinding[] {
  const isFixed = fixedMatcher(i.fixed, i.c);
  const varTxs = (m: YearMonth) => i.monthTxs(m).filter((t) => i.c.isExp(t) && !isFixed(t));
  const per = i.months.map((m) => ({ month: m, txs: varTxs(m) }));
  const amountOf = (txs: readonly Transaction[]) => -txs.reduce((s, t) => s + t.amount, 0);
  const totals = per.map((p) => amountOf(p.txs));
  const out: ExplainFinding[] = [];

  // En måned langt over de andre (≥ 30 % og ≥ 1.500 kr. over midten af de øvrige)
  if (per.length >= 3) per.forEach((p, k) => {
    const others = median(totals.filter((_, j) => j !== k));
    if (totals[k]! > others * 1.3 && totals[k]! - others >= 1500) out.push({ kind: "outlier", month: p.month, amount: totals[k]!, others });
  });

  // Store enkeltkøb hos et sted, du ikke handler hver måned (de 5 største over 1.000 kr. og 10 % af månedens variable forbrug)
  const seen = new Map<string, number>();
  for (const p of per) for (const k of new Set(p.txs.map(recurringKey))) seen.set(k, (seen.get(k) ?? 0) + 1);
  const big = per.flatMap((p, k) => p.txs.filter((t) => -t.amount >= Math.max(1000, totals[k]! * 0.1) && !t.manual && (seen.get(recurringKey(t)) ?? 0) < 2))
    .sort((a, b) => a.amount - b.amount).slice(0, 5);
  for (const tx of big) out.push({ kind: "big", tx });

  // Kategorier, der ligner faste udgifter: betalt alle måneder, næsten samme beløb (±10 %), højst 2 betalinger pr. måned
  if (per.length >= 2) for (const cat of i.categories) {
    if (cat.kind !== "expense" || i.fixedCats.includes(cat.id)) continue;
    const sums = per.map((p) => p.txs.filter((t) => String(i.c.effCat(t)) === cat.id));
    if (sums.some((l) => !l.length || l.length > 2)) continue;
    const vals = sums.map(amountOf), mid = median(vals);
    if (mid >= 200 && vals.every((v) => Math.abs(v - mid) <= mid * 0.1)) out.push({ kind: "fixedLike", category: cat, amount: mid });
  }

  // Posteringer uden kategori tæller som variabelt forbrug
  const none = per.flatMap((p) => p.txs.filter((t) => !i.c.effCat(t)));
  if (none.length) out.push({ kind: "uncategorized", count: none.length, amount: amountOf(none) / per.length });
  return out;
}
