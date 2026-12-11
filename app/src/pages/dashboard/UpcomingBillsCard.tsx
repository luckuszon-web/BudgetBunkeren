import { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { useTxSheet } from "@/features/tx-sheet";
import { upcomingBills } from "@/features/upcoming-bills";
import { monthOf } from "@/lib/finance-engine";
import { todayIso } from "@/lib/today";

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const CAD = { monthly: "", quarterly: "kvartal", annual: "årlig" } as const;

/** De faste regninger, der trækkes de næste 30 dage – så man ved, hvad der er på vej. Tryk for tidligere betalinger. */
export function UpcomingBillsCard({ limit = 8 }: { limit?: number }) {
  const { derived } = useFinance();
  const sheet = useTxSheet(), today = todayIso();
  const bills = useMemo(() => (derived ? upcomingBills(derived.fixedExpenses, today, derived.monthTxs(monthOf(today))) : []), [derived, today]);
  if (!derived) return null;
  const total = bills.reduce((s, b) => s + b.amount, 0);
  return (
    <Card title="Kommende regninger" action={<span className="text-xs text-muted-foreground">næste 30 dage</span>}>
      {!bills.length ? <p className="text-sm text-muted-foreground">Ingen faste regninger de næste 30 dage – eller appen har ikke set dem gå igen endnu.</p> : <>
        <p className="mb-3 text-2xl font-semibold num"><Money value={total} /> <span className="text-sm font-normal text-muted-foreground">i alt · {bills.length} regninger</span></p>
        <ul className="divide-y divide-border">
          {bills.slice(0, limit).map((b) => (
            <li key={b.key}>
              <button type="button" onClick={() => sheet.open({ title: b.name, keys: [b.key], range: "12m" })} className="flex w-full items-center gap-3 py-2 text-left text-sm">
                <span className="w-20 shrink-0 text-xs text-muted-foreground">{fmt(b.date)}</span>
                <span className="min-w-0 flex-1 truncate">{b.name}{CAD[b.cadence] && <span className="ml-1 text-xs text-muted-foreground">({CAD[b.cadence]})</span>}</span>
                <Money value={b.amount} className="font-medium" />
              </button>
            </li>
          ))}
        </ul>
        {bills.length > limit && <p className="mt-2 text-xs text-muted-foreground">+{bills.length - limit} mere</p>}
      </>}
    </Card>
  );
}
