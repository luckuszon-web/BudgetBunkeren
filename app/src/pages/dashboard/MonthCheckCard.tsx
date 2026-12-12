import { useMemo, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useFinance } from "@/features/finance-store";
import { monthToCheck } from "@/features/month-check";
import { monthName, todayIso } from "@/lib/today";
import { MonthCheckDialog } from "./MonthCheckDialog";

const LATER = "bb-month-check-later";
const later = (m: string) => { try { return sessionStorage.getItem(LATER) === m; } catch { return false; } };

/** Opfordring på Overblik i starten af en ny måned: gennemgå sidste måned på 1 minut. Forsvinder, når det er gjort. */
export function MonthCheckCard() {
  const { state, derived } = useFinance();
  const done = state.data?.prefs?.monthChecks;
  const month = useMemo(() => (derived ? monthToCheck(todayIso(), done ?? [], derived.monthsWithData) : null), [derived, done]);
  const [open, setOpen] = useState(false), [hidden, setHidden] = useState(false);
  if (!month || ((hidden || later(month)) && !open)) return null;
  return (
    <>
      <section aria-label="Månedens tjek" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-primary/40 bg-card p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><ClipboardCheck size={20} /></span>
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-semibold">Månedens tjek: {monthName(month, false)}</p>
          <p className="text-sm text-muted-foreground">Et hurtigt kig på sidste måned – manglende kategorier, budgetter og hvad du fik tilovers.</p>
        </div>
        <div className="flex w-full justify-end gap-2 sm:w-auto">
          <Button onClick={() => { try { sessionStorage.setItem(LATER, month); } catch { /* ok */ } setHidden(true); }}>Senere</Button>
          <Button variant="primary" onClick={() => setOpen(true)}>Start</Button>
        </div>
      </section>
      {open && <MonthCheckDialog month={month} onClose={() => setOpen(false)} />}
    </>
  );
}
