import { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { budgetAccount } from "@/features/budget-account";
import { useFinance } from "@/features/finance-store";
import { currentMonth, monthName } from "@/lib/today";

/** Budgetkonto: overfør et fast beløb hver måned, så de store regninger altid er dækket. */
export function BudgetAccountCard() {
  const { derived } = useFinance();
  const a = useMemo(() => budgetAccount(derived?.spreadBills ?? [], currentMonth()), [derived]);
  if (!derived || !a.items.length) return null;
  return (
    <Card title="Budgetkonto til de store regninger">
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-muted/50 p-3"><dt className="text-xs text-muted-foreground">Overfør hver måned</dt><dd className="text-xl font-semibold num"><Money value={a.monthly} /></dd></div>
        <div className="rounded-xl bg-muted/50 p-3"><dt className="text-xs text-muted-foreground">Bør stå på kontoen nu</dt><dd className="text-xl font-semibold num"><Money value={a.shouldHave} /></dd></div>
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">Sæt en fast overførsel op til en særskilt konto. Så ligger pengene klar, når regningerne kommer.</p>
      <ul className="mt-3 divide-y divide-border">
        {a.items.map((i) => (
          <li key={i.key} className="py-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate">{i.name}</span>
              <span className="text-xs text-muted-foreground">{monthName(i.next)}</span>
              <Money value={i.amount} className="w-24 text-right font-medium" />
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-muted" role="progressbar" aria-label={`Sparet op til ${i.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((i.saved / i.amount) * 100)}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (i.saved / i.amount) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
