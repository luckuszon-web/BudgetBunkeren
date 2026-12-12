import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { buildSuggester, ruleKeyword } from "@/features/uncategorized";
import { displayName } from "@/lib/display-name";
import type { Category, Transaction } from "@/types/finance";
import { CategorySelect } from "./CategorySelect";

const chip = (c: Category, on: boolean, pick: (id: string) => void) => (
  <button key={c.id} type="button" onClick={() => pick(c.id)}
    className={`rounded-full border px-3 py-2 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent"}`}>
    <CategoryIcon category={c} inline />{c.name}
  </button>
);

/** Hurtigt valg af kategori (efter strøg til venstre): forslag øverst, derefter alle kategorier i pengenes retning. */
export function QuickCategorySheet({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const { state, derived, actions } = useFinance();
  const [all, setAll] = useState(false);
  const suggest = useMemo(() => (derived && state.data ? buildSuggester(state.data.transactions, derived.classifier, state.data.categories) : null), [derived, state.data]);
  if (!tx || !derived || !state.data || !suggest) return null;
  const c = derived.classifier, cur = c.effCat(tx), cats = state.data.categories, hidden = new Set(state.data.prefs?.hiddenCats ?? []);
  const sugg = suggest(tx, 4).map((id) => cats.find((x) => x.id === id)).filter((x): x is Category => !!x);
  const out = tx.amount < 0, kw = ruleKeyword(tx);
  const rest = cats.filter((x) => (out ? x.kind === "expense" : x.kind === "income") && !hidden.has(x.id) && !sugg.includes(x)).sort((a, b) => a.name.localeCompare(b.name, "da"));
  const pick = async (id: string | null) => {
    if (!id) return;
    onClose(); setAll(false);
    if (all && kw) await actions.createRule(kw, id); else await actions.setCategory(tx.id, id);
  };
  return (
    <Modal open title={displayName(tx)} onClose={() => { setAll(false); onClose(); }}>
      <p className="mb-3 text-sm text-muted-foreground"><Money value={tx.amount} signed /> · nu: {c.catById(cur)?.name ?? "uden kategori"}</p>
      {sugg.length > 0 && <>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Forslag</p>
        <div className="mb-4 flex flex-wrap gap-2">{sugg.map((x) => chip(x, false, (id) => void pick(id)))}</div>
      </>}
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{out ? "Udgifter" : "Indtægter"}</p>
      <div className="mb-4 flex flex-wrap gap-2">{rest.map((x) => chip(x, x.id === cur, (id) => void pick(id)))}</div>
      <CategorySelect categories={cats} value={null} emptyLabel="Overførsel, engangskøb m.m. …" aria-label="Andre kategorityper" onChange={(id) => void pick(id)} className="w-full py-2" />
      {kw && (
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
          Gælder alle med "{kw}" – nu og fremover
        </label>
      )}
    </Modal>
  );
}
