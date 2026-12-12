import { useMemo } from "react";
import { Money } from "@/components/ui/Money";
import { fixedMatcher, sumOut } from "@/lib/finance-engine";
import type { FinanceDerived } from "@/features/finance-selectors";

/** Periodens udgifter delt op: i alt, faste (husleje, abonnementer m.m.) og variable (resten). */
export function BudgetSplit({ d }: { d: FinanceDerived }) {
  const s = useMemo(() => {
    const c = d.classifier, isFixed = fixedMatcher(d.fixedExpenses, c), exp = d.periodCalc.filter(c.isExp);
    const fixed = sumOut(exp.filter(isFixed), c), total = sumOut(exp, c);
    return { total, fixed, variable: total - fixed };
  }, [d]);
  const coming = d.available?.upcoming ?? 0;
  const tiles: [string, number, string][] = [
    ["Udgifter i alt", s.total, ""],
    ["Faste", s.fixed, coming > 0 ? "på vej" : ""],
    ["Variable", s.variable, ""],
  ];
  return (
    <dl className="mt-4 grid grid-cols-3 gap-2">
      {tiles.map(([l, v, note]) => (
        <div key={l} className="min-w-0 rounded-xl bg-muted px-3 py-2">
          <dt className="truncate text-xs text-muted-foreground">{l}</dt>
          <dd className="text-sm font-semibold num sm:text-base"><Money value={v} /></dd>
          {note && <dd className="text-xs leading-tight text-muted-foreground num">+<Money value={coming} /> {note}</dd>}
        </div>
      ))}
    </dl>
  );
}
