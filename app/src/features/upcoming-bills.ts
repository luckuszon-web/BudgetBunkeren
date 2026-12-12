/** Kommende regninger: faste udgifter, der forventes trukket de næste `days` dage (dato og beløb). */
import type { FixedExpenseItem, IsoDate, Transaction } from "@/types/finance";
import { addDays, nextCharge } from "@/lib/finance-engine";
import { merchantName } from "@/lib/merchant-name";

export interface UpcomingBill { key: string; name: string; date: IsoDate; amount: number; cadence: FixedExpenseItem["cadence"]; category_id?: string }

export function upcomingBills(fixed: readonly FixedExpenseItem[], today: IsoDate, monthTxs: readonly Transaction[], days = 30): UpcomingBill[] {
  const until = addDays(today, days);
  return fixed.filter((f) => f.amount > 0)
    .map((f) => ({ key: f.key, name: merchantName(f.name), date: nextCharge(f, today, monthTxs), amount: f.amount, cadence: f.cadence, ...(f.category_id ? { category_id: f.category_id } : {}) }))
    .filter((b) => b.date >= today && b.date <= until)
    .sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
}
