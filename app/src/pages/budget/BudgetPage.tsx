import { useMemo, useState } from "react";
import { Layers, Lightbulb, Plus, Star } from "lucide-react";
import { BudgetGroupRow } from "./BudgetGroupRow";
import { GroupDialog } from "./GroupDialog";
import { SuggestAllDialog } from "./SuggestAllDialog";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { PageHeader } from "@/components/layout/PageHeader";
import { PeriodPicker } from "@/components/layout/PeriodPicker";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useFinance } from "@/features/finance-store";
import { periodElapsed, periodRange } from "@/features/finance-state";
import { budgetTone, elapsedFraction, spendByCategory } from "@/lib/finance-engine";
import { todayIso } from "@/lib/today";
import type { Category } from "@/types/finance";
import { CategoryDialog } from "@/pages/settings/CategoryDialog";
import { BudgetRow } from "./BudgetRow";
import { isPinned, localPins } from "@/features/local-pins";
import { SpreadBillsCard } from "./SpreadBillsCard";
import { BudgetAccountCard } from "./BudgetAccountCard";
import { UpcomingBillsCard } from "@/pages/dashboard/UpcomingBillsCard";
import { SubscriptionsCard } from "./SubscriptionsCard";
import { BudgetSplit } from "./BudgetSplit";

export function BudgetPage() {
  const { state, derived, actions } = useFinance();
  const [edit, setEdit] = useState<{ category: Category | null } | null>(null), [suggestAll, setSuggestAll] = useState(false), [groupsOpen, setGroupsOpen] = useState(false);
  const range = periodRange(state.period);
  const elapsed = state.period.gran === "month" ? elapsedFraction(state.period.key, todayIso()) : periodElapsed(state.period, todayIso());

  // Udgiftskategorier uden budget, med periodens forbrug (størst først)
  const without = useMemo(() => {
    if (!derived || !state.data) return [];
    const spent = spendByCategory(derived.calcTxs.filter((t) => t.date >= range.from && t.date <= range.to), derived.classifier);
    return state.data.categories.filter((c) => c.kind === "expense" && !(c.monthly_budget > 0) && !(state.data!.prefs?.hiddenCats ?? []).includes(c.id))
      .map((c) => ({ c, spent: spent.get(c.id) ?? 0 })).sort((a, b) => b.spent - a.spent || a.c.name.localeCompare(b.c.name, "da"));
  }, [derived, state.data, range.from, range.to]);

  if (!derived) return null;
  // Årsbudgetter tæller ikke med i periodens samlede budget (de vises for hele året)
  const total = derived.budgets.filter((b) => !b.year).reduce((s, b) => ({ spent: s.spent + b.spent, budget: s.budget + b.budget }), { spent: 0, budget: 0 });
  const ratio = total.budget ? total.spent / total.budget : 0;
  // Fremhævede poster øverst (i databasen eller på enheden, hvis opdatering 021 ikke er kørt)
  // Grupper (fx "Mad i alt") samler månedsposter under ét tal; posterne i en gruppe vises kun inde i gruppen
  const groups = (state.data?.prefs?.catGroups ?? []).map((g) => ({ g, items: derived.budgets.filter((b) => !b.year && g.categoryIds.includes(b.category.id)) })).filter((x) => x.items.length);
  const grouped = new Set(groups.flatMap((x) => x.items.map((b) => b.category.id))), loose = derived.budgets.filter((b) => !grouped.has(b.category.id));
  const local = localPins(), pinnedB = loose.filter((b) => isPinned(b.category, local)), rest = loose.filter((b) => !isPinned(b.category, local));
  const restB = rest.filter((b) => !b.year), yearB = rest.filter((b) => b.year);
  const row = (b: (typeof derived.budgets)[number]) => <BudgetRow key={b.category.id} b={b} elapsed={elapsed} onEdit={() => setEdit({ category: b.category })}
    pinned={isPinned(b.category, local)} onPin={() => void actions.setPinned(b.category.id, !isPinned(b.category, local))} />;

  return (
    <>
      <PageHeader title="Budget" action={<PeriodPicker />} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Samlet" action={<Button variant="soft" icon={<Plus size={16} />} onClick={() => setEdit({ category: null })}>Ny kategori</Button>}>
            {derived.budgets.length ? (
              <>
                <p className="text-2xl font-semibold num"><Money value={total.spent} /> <span className="text-base font-normal text-muted-foreground">af <Money value={total.budget} /></span></p>
                <div className="mt-2"><ProgressBar ratio={ratio} tone={budgetTone(ratio, elapsed)} marker={elapsed} label="Samlet forbrug mod budget" /></div>
                <p className="mt-2 text-xs text-muted-foreground">Stregen viser, hvor langt vi er i perioden. {derived.overBudget.length ? `${derived.overBudget.length} over budget.` : "Ingen over budget."}</p>
              </>
            ) : <p className="text-sm text-muted-foreground">Du har ingen budgetter endnu. Sæt et budget på en kategori nedenfor.</p>}
            <BudgetSplit d={derived} />
          </Card>
          {derived.budgets.length > 0 && (
            <Card title="Kategorier med budget" action={<Button variant="ghost" icon={<Layers size={14} />} className="min-h-8 px-2.5 text-xs" onClick={() => setGroupsOpen(true)}>Grupper</Button>}>
              {pinnedB.length > 0 && <>
                <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground"><Star size={12} className="text-warning" fill="currentColor" /> Fremhævet</p>
                <ul className="divide-y divide-border">{pinnedB.map(row)}</ul>
                {(restB.length > 0 || groups.length > 0) && <p className="mb-1 mt-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground">Øvrige</p>}
              </>}
              <ul className="divide-y divide-border">
                {groups.map(({ g, items }) => <BudgetGroupRow key={g.id} name={g.name} items={items} elapsed={elapsed}>{items.map(row)}</BudgetGroupRow>)}
                {restB.map(row)}
              </ul>
              {yearB.length > 0 && <>
                <p className="mb-1 mt-4 border-t border-border pt-3 text-xs font-medium text-muted-foreground">Årsbudgetter {yearB[0]!.year} – hele året under ét</p>
                <ul className="divide-y divide-border">{yearB.map(row)}</ul>
              </>}
              <p className="mt-3 text-xs text-muted-foreground">
                Tryk på en post for at se og flytte dens posteringer – blyanten retter navn, ikon og budget. {!pinnedB.length && "Tryk på ☆ for at fremhæve de vigtigste poster øverst. "}
                {!derived.budgets.some((b) => b.year) && "Svinger en post meget (fx rejser)? Tryk på blyanten og vælg år."}
              </p>
            </Card>
          )}
        </div>
        <Card title="Uden budget" action={without.length > 0 ? <Button variant="soft" icon={<Lightbulb size={14} />} className="min-h-8 px-2.5 text-xs" onClick={() => setSuggestAll(true)}>Foreslå budgetter</Button> : undefined}>
          {!without.length ? <p className="text-sm text-muted-foreground">Alle udgiftskategorier har et budget.</p> : (
            <ul className="divide-y divide-border">
              {without.map(({ c, spent }) => (
                <li key={c.id} className="flex items-center gap-2 py-2 first:pt-0 last:pb-0">
                  <CategoryIcon category={c} />
                  <span className="min-w-0 flex-1 truncate text-sm">{c.name}<span className="block text-xs text-muted-foreground"><Money value={spent} /> brugt</span></span>
                  <Button variant="ghost" className="min-h-8 px-2.5 text-xs" onClick={() => setEdit({ category: c })}>Sæt budget</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2"><UpcomingBillsCard /><SpreadBillsCard /><BudgetAccountCard /><SubscriptionsCard /></div>
      <GroupDialog open={groupsOpen} categories={derived.budgets.filter((b) => !b.year).map((b) => b.category)} onClose={() => setGroupsOpen(false)} />
      <SuggestAllDialog open={suggestAll} categories={without.map((w) => w.c)} onClose={() => setSuggestAll(false)} />
      <CategoryDialog open={!!edit} category={edit?.category ?? null} onClose={() => setEdit(null)} />
    </>
  );
}
