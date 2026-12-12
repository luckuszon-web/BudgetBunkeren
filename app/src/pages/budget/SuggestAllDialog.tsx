import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { suggestBudget } from "@/features/budget-suggest";
import { currentMonth } from "@/lib/today";
import type { Category } from "@/types/finance";

/** Opret budget for alle udgiftskategorier uden budget på én gang – beløb ud fra dit snit (kan fravælges). */
export function SuggestAllDialog({ open, categories, onClose }: { open: boolean; categories: readonly Category[]; onClose: () => void }) {
  const { derived, actions } = useFinance();
  const rows = useMemo(() => (derived ? categories.map((c) => ({ c, s: suggestBudget(c.id, "month", derived, currentMonth()) })).filter((r) => r.s) : []),
    [categories, derived]);
  const [off, setOff] = useState<Set<string>>(new Set()), [busy, setBusy] = useState(false);
  const chosen = rows.filter((r) => !off.has(r.c.id));
  const total = chosen.reduce((s, r) => s + r.s!.amount, 0);
  const create = async () => {
    setBusy(true);
    for (const r of chosen) await actions.saveCategory({ id: r.c.id, name: r.c.name, kind: r.c.kind, monthly_budget: r.s!.amount, budget_week: false });
    setBusy(false); onClose();
    actions.notify("success", `${chosen.length} budgetter oprettet – ret dem når som helst med blyanten.`);
  };
  return (
    <Modal open={open} onClose={onClose} title="Foreslå budgetter"
      footer={<><Button onClick={onClose}>Fortryd</Button><Button variant="primary" disabled={!chosen.length || busy} onClick={() => void create()}>{busy ? "Opretter …" : `Opret ${chosen.length} budgetter`}</Button></>}>
      {!rows.length ? <p className="text-sm text-muted-foreground">Der er ikke nok historik endnu – prøv igen, når der er gået en hel måned.</p> : <>
        <p className="mb-3 text-sm text-muted-foreground">Beløbene er dit snit pr. måned de seneste måneder, rundet lidt op. Fjern fluebenet ved dem, du ikke vil have budget på.</p>
        <ul className="divide-y divide-border">
          {rows.map(({ c, s }) => (
            <li key={c.id}>
              <label className="flex items-center gap-3 py-2 text-sm">
                <input type="checkbox" checked={!off.has(c.id)} onChange={() => setOff((o) => { const n = new Set(o); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })} className="h-4 w-4 accent-[var(--color-primary)]" />
                <span className="min-w-0 flex-1 truncate"><CategoryIcon category={c} inline />{c.name}</span>
                <Money value={s!.amount} className="text-sm font-medium" /><span className="text-xs text-muted-foreground">/md.</span>
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">I alt <Money value={total} className="font-semibold" /> pr. måned</p>
      </>}
    </Modal>
  );
}
