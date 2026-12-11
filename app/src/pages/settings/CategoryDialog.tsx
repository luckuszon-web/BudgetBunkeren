import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useFinance } from "@/features/finance-store";
import { useAction, useServices } from "@/features/services-context";
import type { Category, CategoryKind } from "@/types/finance";
import { BudgetPeriodField, PERIOD_UNIT, periodOf, type BudgetPeriod } from "@/components/ui/BudgetPeriodField";
import { CategorySelect } from "@/pages/transactions/CategorySelect";
import { krInput, parseKr } from "@/pages/plan/plan-labels";
import { Lightbulb } from "lucide-react";
import { formatKr } from "@/lib/finance-engine";
import { currentMonth } from "@/lib/today";
import { suggestBudget } from "@/features/budget-suggest";

export const KIND_TEXT: Record<CategoryKind, string> = {
  expense: "Udgift", income: "Indtægt", transfer: "Overførsel (tæller ikke)", oneoff: "Engangskøb (holdes udenfor)", ignore: "Ignoreret (helt ude)",
};

/** Ret navn, ikon, type og budget – eller slet kategorien og flyt dens posteringer, regler og indtastede beløb. */
export function CategoryDialog({ open, category, onClose }: { open: boolean; category: Category | null; onClose: () => void }) {
  const { state, user, actions } = useFinance();
  const { settings } = useServices();
  const act = useAction();
  const [f, setF] = useState({ name: "", icon: "", kind: "expense" as CategoryKind, budget: "", period: "month" as BudgetPeriod, rollover: false });
  const hiddenIds = state.data?.prefs?.hiddenCats ?? [];
  const { derived } = useFinance();
  const sugg = derived && category && f.kind === "expense" ? suggestBudget(category.id, f.period, derived, currentMonth()) : null;
  const [moveTo, setMoveTo] = useState<string | null>(null), [deleting, setDeleting] = useState(false);
  useEffect(() => {
    if (!open) return;
    act.setError(null); setDeleting(false); setMoveTo(null);
    setF({ name: category?.name ?? "", icon: category?.icon ?? "", kind: category?.kind ?? "expense", budget: category?.monthly_budget ? krInput(category.monthly_budget) : "", period: periodOf(category), rollover: !!category?.rollover_from });
  }, [open, category]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    const budget = f.budget.trim() ? parseKr(f.budget) : 0;
    if (!(budget >= 0)) return act.setError("Tjek budgettet.");
    const saved = await actions.saveCategory({ ...(category ? { id: category.id } : {}), name: f.name, kind: f.kind, icon: f.icon.trim() || null,
      monthly_budget: f.kind === "expense" ? budget : 0, budget_week: f.kind === "expense" && f.period === "week",
      ...(f.period === "year" || category?.budget_year ? { budget_year: f.kind === "expense" && f.period === "year" } : {}),
      // Overfør rest: fra denne måned (beholdes, hvis det allerede var slået til)
      ...(f.rollover !== !!category?.rollover_from ? { rollover_from: f.rollover && f.kind === "expense" && f.period === "month" && budget > 0 ? currentMonth() : null } : {}) });
    if (saved) onClose();
  }
  async function remove() {
    if (!category) return;
    const n = await act.run(() => settings.deleteCategory(user?.id ?? "", category.id, moveTo));
    if (n !== undefined) { await actions.refresh(); onClose(); }
  }

  return (
    <Modal open={open} onClose={onClose} title={category ? category.name : "Ny kategori"}
      footer={deleting ? <>
        <Button onClick={() => setDeleting(false)}>Fortryd</Button>
        <Button variant="danger" disabled={act.busy} onClick={remove}>{act.busy ? "Sletter …" : moveTo ? "Slå sammen" : "Slet kategorien"}</Button>
      </> : <>
        {category && <Button variant="danger" className="mr-auto" onClick={() => setDeleting(true)}>Slet / slå sammen</Button>}
        <Button onClick={onClose}>Fortryd</Button>
        <Button variant="primary" onClick={save}>Gem</Button>
      </>}>
      {deleting ? (
        <div className="grid gap-3">
          <p className="text-sm">Vælg en kategori for at <b>slå "{category?.name}" sammen</b> med den – posteringer, regler og indtastede beløb flyttes dertil, og "{category?.name}" slettes.</p>
          <CategorySelect categories={(state.data?.categories ?? []).filter((c) => c.id !== category?.id)} value={moveTo} onChange={setMoveTo}
            emptyLabel="Ingen – slet bare (posteringer bliver uden kategori)" aria-label="Flyt til" className="py-2" />
        </div>
      ) : (
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div className="grid grid-cols-[4rem_1fr] gap-3">
            <Label text="Ikon"><Input value={f.icon} maxLength={4} onChange={(e) => setF({ ...f, icon: e.target.value })} /></Label>
            <Label text="Navn"><Input value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Label>
          </div>
          <Label text="Type">
            <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as CategoryKind })}>
              {(Object.keys(KIND_TEXT) as CategoryKind[]).map((k) => <option key={k} value={k}>{KIND_TEXT[k]}</option>)}
            </Select>
          </Label>
          {f.kind === "expense" && (
            <>
              <BudgetPeriodField value={f.period} onChange={(period) => setF({ ...f, period })} />
              <Label text={`Budget ${PERIOD_UNIT[f.period]} (kr.)`}><Input inputMode="decimal" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} placeholder="Intet budget" /></Label>
              {sugg && (
                <button type="button" onClick={() => setF({ ...f, budget: krInput(sugg.amount) })} className="-mt-1 flex items-center gap-1.5 justify-self-start rounded-full bg-accent px-3 py-1.5 text-xs text-accent-foreground">
                  <Lightbulb size={13} /> Forslag: {formatKr(sugg.amount)} {PERIOD_UNIT[f.period]} – dit snit de sidste {sugg.months} mdr. <b>Brug</b>
                </button>
              )}
              {f.period === "month" && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={f.rollover} onChange={(e) => setF({ ...f, rollover: e.target.checked })} className="h-4 w-4" />
                  Overfør det ubrugte til næste måned (og træk et overforbrug fra)
                </label>
              )}
            </>
          )}
          {category && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={hiddenIds.includes(category.id)} onChange={(e) => actions.setPrefs({ hiddenCats: e.target.checked ? [...hiddenIds, category.id] : hiddenIds.filter((x) => x !== category.id) })} className="h-4 w-4" />
              Skjul i lister og vælgere (bruger du den ikke, så fylder den ikke)
            </label>
          )}
          <button type="submit" hidden />
        </form>
      )}
      {act.error && <p role="alert" className="mt-2 text-sm text-destructive">{act.error}</p>}
    </Modal>
  );
}
