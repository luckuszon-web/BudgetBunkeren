import { Fragment } from "react";
import { Money } from "@/components/ui/Money";
import { addDays, type Classifier } from "@/lib/finance-engine";
import { todayIso } from "@/lib/today";
import type { Transaction } from "@/types/finance";
import { TransactionRow, type RowHandlers } from "./TransactionRow";

const dayLabel = (d: string, today: string) => d === today ? "I dag" : d === addDays(today, -1) ? "I går"
  : new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "short", year: d.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric", timeZone: "UTC" });

/** Posteringslisten – delt op i dage med dagens sum, når den er sorteret efter dato. */
export function TxList({ list, byDay, classifier, h, splitCount, saving, selectMode, sel, names }: {
  list: Transaction[]; byDay: boolean; classifier: Classifier; h: RowHandlers; splitCount: Map<string, number>; saving: readonly string[];
  selectMode: boolean; sel: ReadonlySet<string>; names?: unknown;
}) {
  const today = todayIso();
  const row = (t: Transaction) => <TransactionRow key={t.id} t={t} classifier={classifier} h={h} names={names} showDate={!byDay}
    splitCount={splitCount.get(t.id) ?? 0} saving={saving.includes(t.id)} selectMode={selectMode} selected={sel.has(t.id)} />;
  if (!byDay) return <ul>{list.map(row)}</ul>;
  const days: { d: string; txs: Transaction[] }[] = [];
  for (const t of list) { const last = days[days.length - 1]; if (last?.d === t.date) last.txs.push(t); else days.push({ d: t.date, txs: [t] }); }
  return (
    <div>
      {days.map(({ d, txs }) => {
        const sum = txs.filter((t) => classifier.kindOf(t) !== "ignore").reduce((s, t) => s + t.amount, 0);
        return (
          <Fragment key={d}>
            <h3 className="flex items-baseline justify-between px-2 pt-4 pb-1 text-xs font-medium text-muted-foreground first:pt-0">
              <span className="first-letter:uppercase">{dayLabel(d, today)}</span><Money value={sum} signed className="num" />
            </h3>
            <ul aria-label={dayLabel(d, today)}>{txs.map(row)}</ul>
          </Fragment>
        );
      })}
    </div>
  );
}
