import { useMemo, useState } from "react";
import { BarCompareChart } from "@/components/charts/BarCompareChart";
import { Card } from "@/components/ui/Card";
import { useFinance } from "@/features/finance-store";
import { incomeExpense } from "@/features/income-expense";
import { todayIso } from "@/lib/today";

// Søjler: grøn/blå (kan skelnes ved farveblindhed). Linjer: hver sin farve OG sit stiplingsmønster.
const C = { inc: "var(--color-chart-1)", out: "var(--color-chart-3)", salary: "var(--color-chart-4)", fixed: "var(--color-chart-2)", variable: "var(--color-chart-5)" };
const fmt = (m: string, o: Intl.DateTimeFormatOptions) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("da-DK", { ...o, timeZone: "UTC" }).replace(".", "");
type Span = "6" | "12" | "ytd" | "last" | "all";
const KEY = "ie-span";
const read = (): Span => { try { const v = localStorage.getItem(KEY); return (["6", "12", "ytd", "last", "all"] as const).includes(v as Span) ? (v as Span) : "6"; } catch { return "6"; } };

/** Indtægter mod udgifter for en valgt periode (hele måneder) med medianlinjer for løn, faste og variable udgifter. */
export function IncomeExpenseCard() {
  const { derived } = useFinance();
  const [span, setSpan] = useState<Span>(read);
  const year = todayIso().slice(0, 4), last = String(+year - 1);
  const pick = (s: Span) => { setSpan(s); try { localStorage.setItem(KEY, s); } catch { /* ok */ } };
  const data = useMemo(() => {
    if (!derived) return null;
    const arg = span === "6" ? 6 : span === "12" ? 12 : span === "all" ? 120 : { year: span === "ytd" ? year : last };
    return incomeExpense({ ...derived.scoreCtx, salaryCategoryId: derived.salaryCategoryId }, arg);
  }, [derived, span, year, last]);
  if (!data) return null;
  const { months, median } = data, many = months.length > 12;
  // Januar og første måned får årstal med, når perioden går over flere år
  const multiYear = new Set(months.map((m) => m.month.slice(0, 4))).size > 1;
  const labels = months.map((m, i) => fmt(m.month, { month: "short" }) + (multiYear && (i === 0 || m.month.endsWith("-01")) ? ` ’${m.month.slice(2, 4)}` : ""));
  return (
    <Card title="Indtægter og udgifter" action={
      <select value={span} onChange={(e) => pick(e.target.value as Span)} aria-label="Periode for indtægter og udgifter" className="w-auto rounded-lg border border-border bg-card px-2 py-1 text-sm">
        <option value="6">Seneste 6 mdr.</option><option value="12">Seneste 12 mdr.</option>
        <option value="ytd">I år ({year})</option><option value="last">Sidste år ({last})</option><option value="all">Alt</option>
      </select>}>
      {months.length < 2 ? <p className="text-sm text-muted-foreground">Der skal være mindst to hele måneder med data i perioden.</p> : (
        <>
          <BarCompareChart caption={`Indtægter og udgifter pr. måned, ${months.length} måneder`} labels={labels}
            fullLabels={months.map((m) => fmt(m.month, { month: "long", year: "numeric" }))}
            bars={[{ name: "Indtægter", color: C.inc, values: months.map((m) => m.inc) }, { name: "Udgifter", color: C.out, values: months.map((m) => m.out) }]}
            lines={[
              ...(median.salary != null ? [{ name: "Median løn", color: C.salary, value: median.salary, dash: "8 4" }] : []),
              { name: "Median faste udgifter", color: C.fixed, value: median.fixed, dash: "2 4" },
              { name: "Median variable udgifter", color: C.variable, value: median.variable, dash: "10 3 2 3" },
            ]} />
          <p className="mt-1 text-xs text-muted-foreground">{months.length} hele måneder{many ? " · tryk på en søjle for tal" : ""}. Den igangværende måned er ikke med.</p>
        </>
      )}
    </Card>
  );
}
