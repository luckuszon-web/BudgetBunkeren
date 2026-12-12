/**
 * Budgetkonto: hvor meget skal overføres pr. måned til kvartals-/halvårs-/årsregningerne, og hvor meget bør der stå nu?
 * Efter en betaling starter opsparingen forfra; der lægges 1/n til hver måned, til næste betaling.
 */
import type { YearMonth } from "@/types/finance";
import { monthsBetween, shiftMonth } from "@/lib/finance-engine";
import { CADENCE_MONTHS, type SpreadBill } from "./bill-spread";

export interface AccountItem { key: string; name: string; monthly: number; amount: number; next: YearMonth; saved: number }
export interface BudgetAccount { monthly: number; shouldHave: number; items: AccountItem[] }

export function budgetAccount(bills: readonly SpreadBill[], thisMonth: YearMonth): BudgetAccount {
  const items = bills.filter((b) => b.lastMonth && b.lastAmount > 0).map((b) => {
    const n = CADENCE_MONTHS[b.cadence];
    let next = shiftMonth(b.lastMonth!, n);
    while (next < thisMonth) next = shiftMonth(next, n);
    // Måneder siden seneste betaling (eller siden den forventede, hvis en betaling er udeblevet), højst n
    const since = Math.min(n, n - monthsBetween(thisMonth, next));
    return { key: b.key, name: b.name, monthly: b.monthly, amount: b.lastAmount, next, saved: Math.max(0, since) * b.monthly };
  }).sort((a, b) => a.next.localeCompare(b.next) || b.amount - a.amount);
  return { monthly: items.reduce((s, i) => s + i.monthly, 0), shouldHave: items.reduce((s, i) => s + i.saved, 0), items };
}
