import { useState, type ReactNode } from "react";
import { ChevronDown, Layers } from "lucide-react";
import { Money } from "@/components/ui/Money";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { budgetTone } from "@/lib/finance-engine";
import type { BudgetStatus } from "@/features/finance-selectors";

/** En budgetgruppe (fx "Mad i alt"): samlet forbrug mod samlet budget – fold ud for at se posterne. */
export function BudgetGroupRow({ name, items, elapsed, children }: { name: string; items: readonly BudgetStatus[]; elapsed: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const spent = items.reduce((s, b) => s + b.spent, 0), budget = items.reduce((s, b) => s + b.budget, 0);
  const ratio = budget ? spent / budget : 0, tone = budgetTone(ratio, elapsed), left = budget - spent;
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 text-left">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><Layers size={15} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold">{name} <span className="text-xs font-normal text-muted-foreground">· {items.length} poster</span></span>
            <span className={`num shrink-0 text-sm ${tone === "bad" ? "text-destructive" : tone === "warn" ? "text-warning" : "text-muted-foreground"}`}>{Math.round(ratio * 100)} %</span>
          </span>
          <span className="mt-1.5 block"><ProgressBar ratio={ratio} tone={tone} marker={elapsed < 1 ? elapsed : undefined} label={`${name}: ${Math.round(ratio * 100)} % brugt`} /></span>
          <span className="mt-1 flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
            <span><Money value={spent} /> af <Money value={budget} /></span>
            <span className={left < 0 ? "text-destructive" : ""}>{left < 0 ? <>Over med <Money value={-left} /></> : <><Money value={left} /> tilbage</>}</span>
          </span>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <ul className="mt-3 ml-4 divide-y divide-border border-l-2 border-border pl-3">{children}</ul>}
    </li>
  );
}
