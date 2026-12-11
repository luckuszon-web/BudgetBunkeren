import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useFinanceActions } from "@/features/finance-store";
import type { Category } from "@/types/finance";
import { BudgetPeriodField, PERIOD_UNIT, periodOf, type BudgetPeriod } from "@/components/ui/BudgetPeriodField";

/** Opret en udgiftskategori med budget, eller ret budgettet på en eksisterende. `category = null` = ny. */
export function BudgetEditor({ open, category, onClose }: { open: boolean; category: Category | null; onClose: () => void }) {
  const actions = useFinanceActions();
  const [name, setName] = useState(""), [amount, setAmount] = useState(""), [period, setPeriod] = useState<BudgetPeriod>("month");
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? ""); setAmount(category?.monthly_budget ? String(category.monthly_budget) : "");
    setPeriod(periodOf(category)); setError(null);
  }, [open, category]);

  async function save(remove = false) {
    const value = remove ? 0 : Number(amount.replace(/\./g, "").replace(",", ".") || 0);
    if (!name.trim()) return setError("Skriv et navn.");
    if (!Number.isFinite(value) || value < 0) return setError("Skriv et beløb på 0 kr. eller mere.");
    setBusy(true);
    const saved = await actions.saveCategory({ ...(category ? { id: category.id } : {}), name: name.trim(), kind: category?.kind ?? "expense",
      monthly_budget: Math.round(value * 100) / 100, budget_week: !remove && period === "week",
      // budget_year sendes kun, når det er (eller var) et årsbudget – så virker det også før databaseopdatering 022
      ...(period === "year" || category?.budget_year ? { budget_year: !remove && period === "year" } : {}) });
    setBusy(false);
    if (saved) onClose(); else setError("Det blev ikke gemt – se beskeden nederst.");
  }

  return (
    <Modal open={open} onClose={onClose} title={category ? `Budget for ${category.name}` : "Ny kategori med budget"}
      footer={<>
        {category?.monthly_budget ? <Button variant="danger" disabled={busy} onClick={() => save(true)} className="mr-auto">Fjern budget</Button> : null}
        <Button onClick={onClose}>Fortryd</Button>
        <Button variant="primary" disabled={busy} onClick={() => save()}>{busy ? "Gemmer …" : "Gem"}</Button>
      </>}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {!category && <Label text="Navn"><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Fx Kæledyr" autoFocus /></Label>}
        <BudgetPeriodField value={period} onChange={setPeriod} />
        <Label text={`Budget ${PERIOD_UNIT[period]} (kr.)`}>
          <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
        </Label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
