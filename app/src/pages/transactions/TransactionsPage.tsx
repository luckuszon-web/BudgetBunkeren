import { useMemo, useState } from "react";
import { ListChecks, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PeriodPicker } from "@/components/layout/PeriodPicker";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { useResource, useServices } from "@/features/services-context";
import type { Transaction } from "@/types/finance";
import { ManualDialog } from "./ManualDialog";
import { SelectionBar } from "./SelectionBar";
import { SplitDialog } from "./SplitDialog";
import { TransactionFilters } from "./TransactionFilters";
import type { RowHandlers } from "./TransactionRow";
import { TxDialog } from "./TxDialog";
import { TxList } from "./TxList";
import { TodoCard } from "./TodoCard";
import { QuickCategorySheet } from "./QuickCategorySheet";
import { SwipeHint } from "./SwipeHint";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchX } from "lucide-react";

const PAGE = 150;

export function TransactionsPage() {
  const { state, derived, actions } = useFinance();
  const { pots } = useServices();
  const pot = useResource((s) => s.pots.fetchPot().catch(() => null));
  const [limit, setLimit] = useState(PAGE), [splitTx, setSplitTx] = useState<Transaction | null>(null), [openTx, setOpenTx] = useState<Transaction | null>(null);
  const [quickTx, setQuickTx] = useState<Transaction | null>(null);
  const [manual, setManual] = useState(false), [selectMode, setSelectMode] = useState(false), [sel, setSel] = useState<Set<string>>(new Set());
  const splitCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of state.data?.splits ?? []) m.set(s.transaction_id, (m.get(s.transaction_id) ?? 0) + 1);
    return m;
  }, [state.data?.splits]);
  const ignoredTx = state.data?.prefs?.ignoredTx;
  const h: RowHandlers = useMemo(() => ({
    onOpen: setOpenTx,
    // Fjernes den sidste markering, går listen tilbage til almindelig visning
    onToggle: (t) => setSel((s) => { const n = new Set(s); if (n.has(t.id)) n.delete(t.id); else n.add(t.id); if (!n.size) setSelectMode(false); return n; }),
    onLongPress: (t) => { navigator.vibrate?.(15); setSelectMode(true); setSel(new Set([t.id])); },
    onQuickCategory: setQuickTx,
    onOneOff: (t) => void actions.setOneOff(t.id, !t.one_off),
    ignored: ignoredTx?.length ? new Set(ignoredTx) : undefined,
  }), [actions, ignoredTx]);
  if (!derived || !state.data) return null;

  const list = derived.listTxs, f = state.filters;
  const selectable = list.filter((t) => !t.manual);
  const sumIn = list.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0), sumOut = list.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);
  const scope = f.dateFrom || f.dateTo ? "i datointervallet" : f.search.trim() ? "i alle måneder" : "i perioden";
  const closeSel = () => { setSelectMode(false); setSel(new Set()); };
  /** Læg de valgte udgifter i den fælles post (springer dem over, der allerede ligger der). */
  const toPot = async () => {
    const p = pot.data; if (!p) return;
    const already = new Set(p.items.map((i) => i.tx_id)), pick = list.filter((t) => sel.has(t.id) && t.amount < 0 && !already.has(t.id));
    try {
      for (const t of pick) await pots.addItem({ pot_id: p.pot.id, kind: "expense", item_date: t.date, amount: Math.abs(t.amount), description: t.text.slice(0, 120),
        category: derived.classifier.catById(derived.classifier.effCat(t))?.name ?? null, tx_id: t.id });
      actions.notify("success", `${pick.length} ${pick.length === 1 ? "udgift" : "udgifter"} lagt i ${p.pot.name}.`); closeSel(); void pot.reload();
    } catch (e) { actions.notify("error", e instanceof Error ? e.message : String(e)); }
  };
  const bulk = async (patch: { category_id?: string | null; one_off?: boolean }) => { if (await actions.patchMany([...sel], patch)) closeSel(); };

  const byDay = !f.sort || f.sort.startsWith("date");
  const iconBtn = "grid size-10 place-items-center rounded-full border border-border bg-card text-foreground hover:bg-muted";

  return (
    <>
      <PageHeader title="Posteringer" action={!f.dateFrom && !f.dateTo && !f.search.trim() ? <PeriodPicker /> : undefined} />
      <TodoCard />
      <div className="mb-3"><TransactionFilters /></div>
      <Card>
        <div className="mb-3 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{list.length} {list.length === 1 ? "postering" : "posteringer"} {scope}</p>
            <p className="flex flex-wrap gap-x-3 text-sm font-medium num"><span className="text-success">+<Money value={sumIn} /></span><span>−<Money value={sumOut} /></span></p>
          </div>
          <button type="button" aria-pressed={selectMode} onClick={() => (selectMode ? closeSel() : setSelectMode(true))}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ${selectMode ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-muted"}`}>
            <ListChecks size={16} />{selectMode ? "Færdig" : "Vælg"}
          </button>
          <button type="button" aria-label="Tilføj kontantkøb" title="Tilføj kontantkøb" onClick={() => setManual(true)} className={iconBtn}><Plus size={18} /></button>
        </div>
        <SwipeHint />
        {!list.length ? <EmptyState icon={SearchX} title="Ingen posteringer matcher" text="Prøv en anden periode, eller ryd søgning og filtre." /> : (
          <TxList list={list.slice(0, limit)} byDay={byDay} classifier={derived.classifier} h={h} splitCount={splitCount} saving={state.saving}
            selectMode={selectMode} sel={sel} names={state.data.prefs?.merchantNames} />
        )}
        {list.length > limit && (
          <button type="button" onClick={() => setLimit(limit + PAGE)} className="mt-3 w-full rounded-xl border border-border py-2 text-sm text-primary">
            Vis flere ({list.length - limit} tilbage)
          </button>
        )}
      </Card>
      {selectMode && <div className="h-28" />}
      {selectMode && (
        <SelectionBar count={sel.size} total={selectable.length} categories={state.data.categories}
          onAll={() => setSel(sel.size === selectable.length ? new Set() : new Set(selectable.map((t) => t.id)))}
          onCategory={(id) => void bulk({ category_id: id })} onOneOff={(v) => void bulk({ one_off: v })} onClose={closeSel}
          potName={pot.data?.pot.name} onPot={() => void toPot()} />
      )}
      <TxDialog tx={openTx} onClose={() => setOpenTx(null)} onSplit={(t) => { setOpenTx(null); setSplitTx(t); }} />
      <SplitDialog tx={splitTx} onClose={() => setSplitTx(null)} />
      <ManualDialog open={manual} onClose={() => setManual(false)} />
      <QuickCategorySheet tx={quickTx} onClose={() => setQuickTx(null)} />
    </>
  );
}
