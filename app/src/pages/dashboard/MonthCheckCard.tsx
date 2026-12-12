import { useMemo, useState } from "react";
import { ClipboardCheck, X } from "lucide-react";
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
      <section aria-label="Månedens tjek" className="mb-3 flex items-center gap-3 rounded-2xl border border-primary/40 bg-card px-3.5 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><ClipboardCheck size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">Månedens tjek: {monthName(month, false)}</p>
          <p className="truncate text-xs text-muted-foreground">Gennemgå sidste måned på 1 minut</p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>Start</Button>
        <button type="button" aria-label="Senere" title="Senere" onClick={() => { try { sessionStorage.setItem(LATER, month); } catch { /* ok */ } setHidden(true); }} className="-mr-1 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X size={16} /></button>
      </section>
      {open && <MonthCheckDialog month={month} onClose={() => setOpen(false)} />}
    </>
  );
}
