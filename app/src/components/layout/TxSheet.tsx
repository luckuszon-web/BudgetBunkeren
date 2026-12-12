import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { periodLabel, periodRange } from "@/features/finance-state";
import { useTxSheet } from "@/features/tx-sheet";
import { catFixedKey, recurringKey, shiftMonth } from "@/lib/finance-engine";
import { merchantName } from "@/lib/merchant-name";
import { currentMonth } from "@/lib/today";
import { displayName } from "@/lib/display-name";
import { TxSheetRow } from "./TxSheetRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { Inbox } from "lucide-react";


/** Bundark med posteringerne bag en kategori eller fast udgift: total, antal, liste og genvej til Posteringer. */
export function TxSheet() {
  const { query, close } = useTxSheet();
  const { state, derived, actions } = useFinance();
  const go = useNavigate();
  const [range, setRange] = useState<"period" | "12m" | "year" | null>(null), [openId, setOpenId] = useState<string | null>(null);
  const r = range ?? query?.range ?? "period";
  const rows = useMemo(() => {
    if (!query || !derived) return [];
    const c = derived.classifier, cats = query.categoryIds ? new Set(query.categoryIds) : null, keys = query.keys ? new Set(query.keys) : null;
    const { from, to } = r === "12m" ? { from: `${shiftMonth(currentMonth(), -11)}-01`, to: "9999" }
      : r === "year" && query.year ? { from: `${query.year}-01-01`, to: `${query.year}-12-31` } : periodRange(state.period);
    return derived.calcTxs.filter((t) => t.date >= from && t.date <= to && (!cats || cats.has(String(c.effCat(t) ?? "none"))) && (!keys || keys.has(recurringKey(t)) || keys.has(catFixedKey(String(c.effCat(t) ?? "")))))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [query, derived, state.period, r]);
  if (!query || !derived) return null;
  const total = -rows.reduce((s, t) => s + t.amount, 0), single = query.categoryIds?.length === 1 ? query.categoryIds[0]! : null;
  const done = () => { setRange(null); setOpenId(null); close(); };
  const c = derived.classifier, cats = state.data?.categories ?? [];
  const same = (t: (typeof rows)[number]) => rows.filter((x) => !x.manual && !x.splitOf && displayName(x) === displayName(t));
  const move = async (t: (typeof rows)[number], categoryId: string, all: boolean) => {
    setOpenId(null);
    // Fordelte dele af en regning flytter den rigtige betaling
    if (all) await actions.patchMany([...new Set(same(t).map((x) => x.spreadOf ?? x.id))], { category_id: categoryId });
    else await actions.setCategory(t.spreadOf ?? t.id, categoryId);
  };
  const openAll = () => {
    actions.setFilters({ search: query.keys?.length === 1 ? merchantName(rows[0]?.counterparty || rows[0]?.text || "") : "", kind: "all", categoryId: single,
      ...(r === "12m" ? { dateFrom: `${shiftMonth(currentMonth(), -11)}-01`, dateTo: null }
        : r === "year" && query.year ? { dateFrom: `${query.year}-01-01`, dateTo: `${query.year}-12-31` } : { dateFrom: null, dateTo: null }) });
    done(); void go({ to: "/posteringer" });
  };
  return (
    <Modal open title={query.title} onClose={done} footer={<>
      {(single || query.keys?.length === 1) && <Button icon={<ListChecks size={16} />} onClick={openAll}>Åbn i Posteringer</Button>}
      <Button variant="primary" onClick={done}>Færdig</Button></>}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div><p className="text-xs text-muted-foreground">I alt</p><p className="text-2xl font-semibold num"><Money value={total} /></p><p className="text-xs text-muted-foreground">{rows.length} {rows.length === 1 ? "postering" : "posteringer"}{r === "12m" && rows.length > 0 && <> · snit <Money value={total / 12} />/md.</>} · tryk for at flytte</p></div>
        <div className="flex rounded-lg bg-muted/60 p-0.5 text-xs" role="tablist" aria-label="Periode">
          {(query.year ? [["year", String(query.year)], ["12m", "12 mdr."]] as const : [["period", periodLabel(state.period)], ["12m", "12 mdr."]] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={r === k} onClick={() => setRange(k)} className={`rounded-md px-2 py-1 ${r === k ? "bg-card font-medium shadow-sm" : "text-muted-foreground"}`}>{l}</button>
          ))}
        </div>
      </div>
      {!rows.length ? <EmptyState compact icon={Inbox} title="Ingen posteringer i perioden" text="Der er intet at vise her endnu." /> : (
        <ul className="divide-y divide-border">
          {rows.slice(0, 150).map((t) => (
            <TxSheetRow key={t.id} t={t} catId={c.effCat(t) ? String(c.effCat(t)) : null} categories={cats} open={openId === t.id}
              onToggle={() => setOpenId(openId === t.id ? null : t.id)} siblings={openId === t.id ? same(t).length : 0} onMove={(id, all) => void move(t, id, all)} />
          ))}
          {rows.length > 150 && <li className="py-2 text-center text-xs text-muted-foreground">+{rows.length - 150} flere – åbn i Posteringer for at se alle</li>}
        </ul>
      )}
    </Modal>
  );
}
