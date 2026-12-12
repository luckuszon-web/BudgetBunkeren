import { useState } from "react";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { FixedDialog } from "./FixedDialog";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { useTxSheet } from "@/features/tx-sheet";
import { avg, monthlyEquivalent, monthOf, spendByCategory } from "@/lib/finance-engine";
import { todayIso } from "@/lib/today";

const row = "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted";

function Total({ label, value }: { label: string; value: number }) {
  return <p className="mb-2 flex items-baseline justify-between gap-2 border-b border-border px-2 pb-2"><span className="text-xs font-medium text-muted-foreground">{label}</span><Money value={value} className="text-base font-semibold" /></p>;
}

/** Under et nøgletal: det, tallet består af – tryk for at se posteringerne. */
export function KeyFigureDrill({ id }: { id: "savings" | "fixed" | "buffer" | "networth" }) {
  const { derived } = useFinance();
  const sheet = useTxSheet();
  const [edit, setEdit] = useState(false);
  if (!derived || (id !== "fixed" && id !== "savings")) return null;
  if (id === "fixed") {
    const list = [...derived.fixedExpenses].filter((f) => f.amount > 0).sort((a, b) => monthlyEquivalent(b) - monthlyEquivalent(a));
    const adjust = <>
      <button type="button" className="mt-2 inline-flex items-center gap-1 px-2 text-sm font-medium text-primary" onClick={() => setEdit(true)}><SlidersHorizontal size={14} /> Tilpas faste udgifter</button>
      {edit && <FixedDialog onClose={() => setEdit(false)} />}
    </>;
    if (!list.length) return <div className="mt-3">{adjust}</div>;
    return (
      <div className="mt-3">
        <Total label="Faste udgifter i alt pr. måned" value={list.reduce((s, f) => s + monthlyEquivalent(f), 0)} />
        <ul>{list.slice(0, 8).map((f) => (
          <li key={f.key}><button type="button" className={row} onClick={() => sheet.open({ title: f.name, keys: [f.key], range: "12m" })}>
            <span className="truncate">{f.name}{f.cadence !== "monthly" && <span className="text-xs text-muted-foreground"> ({f.cadence === "quarterly" ? "kvartal" : "år"})</span>}</span>
            <span className="flex shrink-0 items-center gap-1"><Money value={monthlyEquivalent(f)} /><ChevronRight size={14} className="text-muted-foreground" /></span></button></li>
        ))}</ul>
        <button type="button" className="mt-1 px-2 text-sm text-primary" onClick={() => sheet.open({ title: "Faste udgifter", keys: list.map((f) => f.key), range: "12m" })}>Se alle {list.length} faste udgifter</button>
        <div>{adjust}</div>
      </div>
    );
  }
  // Opsparingsrate: hvor pengene går hen (snit af de seneste 3 hele måneder)
  const months = derived.prevMonths(monthOf(todayIso()), 3), c = derived.classifier;
  const per = new Map<string, number[]>();
  months.forEach((m, i) => { for (const [k, v] of spendByCategory(derived.monthTxs(m), c)) { const a = per.get(k) ?? months.map(() => 0); a[i] = v; per.set(k, a); } });
  const cats = [...per].map(([k, a]) => ({ id: k, name: k === "none" ? "Uden kategori" : c.catById(k)?.name ?? "?", v: avg(a) })).sort((a, b) => b.v - a.v).slice(0, 8);
  if (!cats.length) return null;
  return (
    <div className="mt-3">
      <Total label="Udgifter i alt (snit pr. måned)" value={[...per.values()].reduce((s, a) => s + avg(a), 0)} />
      <p className="mb-1 text-xs font-medium text-muted-foreground">Hvor pengene går hen</p>
      <ul>{cats.map((x) => (
        <li key={x.id}><button type="button" className={row} onClick={() => sheet.open({ title: x.name, categoryIds: [x.id], range: "12m" })}>
          <span className="truncate">{x.name}</span><span className="flex shrink-0 items-center gap-1"><Money value={x.v} /><ChevronRight size={14} className="text-muted-foreground" /></span></button></li>
      ))}</ul>
    </div>
  );
}
