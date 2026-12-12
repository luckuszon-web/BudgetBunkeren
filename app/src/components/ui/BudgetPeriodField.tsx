import type { Category } from "@/types/finance";

export type BudgetPeriod = "month" | "week" | "year";
const OPTIONS: { id: BudgetPeriod; label: string; hint: string }[] = [
  { id: "month", label: "Måned", hint: "Nulstilles den 1. i hver måned." },
  { id: "week", label: "Uge", hint: "Nulstilles hver mandag – godt til fx dagligvarer." },
  { id: "year", label: "År", hint: "Hele kalenderåret under ét – godt til fx rejser, gaver og tøj, hvor forbruget svinger." },
];
export const periodOf = (c: Pick<Category, "budget_week" | "budget_year"> | null | undefined): BudgetPeriod => (c?.budget_year ? "year" : c?.budget_week ? "week" : "month");
export const PERIOD_UNIT: Record<BudgetPeriod, string> = { month: "pr. måned", week: "pr. uge", year: "pr. år" };

/** Vælg om budgettet gælder pr. måned, uge eller år. */
export function BudgetPeriodField({ value, onChange }: { value: BudgetPeriod; onChange: (p: BudgetPeriod) => void }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">Budgettet gælder</span>
      <div className="flex rounded-xl bg-muted/60 p-1 text-sm" role="radiogroup" aria-label="Budgettet gælder">
        {OPTIONS.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
            className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${value === o.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{o.label}</button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{OPTIONS.find((o) => o.id === value)!.hint}</p>
    </div>
  );
}
