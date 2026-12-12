/** Forslag: betalinger, der ser ud til at komme hvert kvartal, halve år eller år – men ikke er markeret til fordeling endnu. */
import type { BillCadence, Transaction, YearMonth } from "@/types/finance";
import { median, monthOf, monthsBetween, recurringKey, shiftMonth, type Classifier } from "@/lib/finance-engine";
import { merchantName } from "@/lib/merchant-name";
import { cadenceLookup, CADENCE_MONTHS } from "./bill-spread";

export interface BillSuggestion { key: string; name: string; cadence: BillCadence; amount: number; lastDate: string; count: number; categoryId: string | null }

/** Kræver ≥2 betalinger (kvartal: ≥3) med næsten samme beløb (±20 %) og jævne mellemrum, og at den seneste stadig er "aktiv". */
export function suggestCadences(txs: readonly Transaction[], c: Classifier, cadences: Readonly<Record<string, BillCadence>>, thisMonth: YearMonth, dismissed: readonly string[] = []): BillSuggestion[] {
  const marked = cadenceLookup(cadences), no = new Set(dismissed);
  const groups = new Map<string, Transaction[]>();
  for (const t of txs) {
    if (t.manual || t.amount >= 0 || !c.isExp(t) || monthOf(t.date) < shiftMonth(thisMonth, -25)) continue;
    const k = recurringKey(t); if (!k || no.has(k) || marked(t)) continue;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  const out: BillSuggestion[] = [];
  for (const [key, list] of groups) {
    const s = [...list].sort((a, b) => a.date.localeCompare(b.date)), ms = s.map((t) => monthOf(t.date));
    if (new Set(ms).size !== ms.length) continue;
    const gaps = ms.slice(1).map((m, i) => monthsBetween(ms[i]!, m)), amounts = s.map((t) => -t.amount), md = median(amounts);
    if (md < 100 || amounts.some((a) => Math.abs(a - md) > md * 0.2)) continue;
    const cadence: BillCadence | null = s.length >= 3 && gaps.every((g) => g >= 2 && g <= 4) ? "quarterly"
      : s.length >= 2 && gaps.every((g) => g >= 5 && g <= 7) ? "halfyear"
      : s.length >= 2 && gaps.every((g) => g >= 11 && g <= 13) ? "annual" : null;
    if (!cadence) continue;
    const last = s.at(-1)!;
    if (monthsBetween(monthOf(last.date), thisMonth) > CADENCE_MONTHS[cadence] + 2) continue;   // ophørt
    out.push({ key, name: merchantName(last.counterparty || last.text), cadence, amount: -last.amount, lastDate: last.date, count: s.length, categoryId: c.effCat(last) });
  }
  return out.sort((a, b) => b.amount - a.amount);
}
