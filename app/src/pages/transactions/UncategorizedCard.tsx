import { useMemo, useState } from "react";
import { ListFilter, Tags } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Money } from "@/components/ui/Money";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useFinance } from "@/features/finance-store";
import { uncategorizedQueue } from "@/features/uncategorized";
import { CategorySelect } from "./CategorySelect";
import { displayName } from "@/lib/display-name";

const LATER = "bb-uncat-later";
const fmtDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const later = () => { try { return sessionStorage.getItem(LATER) === "1"; } catch { return false; } };

/** Øverst under Posteringer: én postering uden kategori ad gangen med forslag – så alt bliver sorteret. */
export function UncategorizedCard() {
  const { state, derived, actions } = useFinance();
  const [skipped, setSkipped] = useState<Set<string>>(new Set()), [hidden, setHidden] = useState(later), [all, setAll] = useState(true);
  const queue = useMemo(() => (derived && state.data ? uncategorizedQueue(state.data.transactions, derived.classifier, state.data.categories) : []),
    [derived, state.data]);
  if (!derived || !state.data || !queue.length || hidden) return null;
  const total = state.data.transactions.filter((t) => !t.manual).length, done = total - queue.length;
  const cur = queue.find((p) => !skipped.has(p.tx.id)) ?? queue[0]!;
  const t = cur.tx, cats = state.data.categories, name = (id: string) => cats.find((c) => c.id === id);
  const who = displayName(t), group = all && cur.similar > 1 && cur.keyword.length >= 3;

  const pick = async (id: string | null) => {
    if (!id) return;
    if (group) await actions.createRule(cur.keyword, id);
    else await actions.setCategory(t.id, id);
  };
  const showAll = () => {
    const from = queue.reduce((m, p) => (p.tx.date < m ? p.tx.date : m), t.date);
    actions.setFilters({ kind: "uncategorized", search: "", categoryId: null, dateFrom: from, dateTo: null });
  };

  return (
    <section aria-label="Mangler kategori" className="mb-4 rounded-2xl border border-primary/40 bg-card p-4">
      <div className="mb-2 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Tags size={18} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{queue.length} {queue.length === 1 ? "postering mangler" : "posteringer mangler"} kategori</h2>
          <p className="text-xs text-muted-foreground">Jo flere der har kategori, jo mere præcise bliver budget, nøgletal og råd.</p>
        </div>
      </div>
      <ProgressBar ratio={total ? done / total : 0} tone="ok" label={`${done} af ${total} posteringer har kategori`} />
      <p className="mt-1 text-right text-[11px] text-muted-foreground num">{Math.floor((done / Math.max(1, total)) * 100)} % sorteret</p>

      <div className="mt-2 rounded-xl bg-muted p-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="min-w-0 truncate font-medium" title={t.text}>{who}</p>
          <Money value={t.amount} signed className={`num shrink-0 font-semibold ${t.amount > 0 ? "text-success" : ""}`} />
        </div>
        <p className="text-xs text-muted-foreground">{fmtDate(t.date)}{` · ${t.counterparty || t.text}`}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Forslag">
          {cur.suggestions.map((id) => { const c = name(id); return c ? (
            <button key={id} type="button" onClick={() => void pick(id)} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:bg-accent">
              {c.icon ? `${c.icon} ` : ""}{c.name}
            </button>) : null; })}
          <CategorySelect categories={cats} value={null} emptyLabel="Anden …" aria-label={`Anden kategori til ${who}`} onChange={(id) => void pick(id)} className="max-w-40 rounded-full py-1.5" />
        </div>
        {cur.similar > 1 && cur.keyword.length >= 3 && (
          <label className="mt-3 flex items-center gap-2 text-xs">
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
            Gælder også de {cur.similar - 1} andre med "{cur.keyword}" – og fremover
          </label>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button className="min-h-9" onClick={() => setSkipped((s) => new Set(s).add(t.id))} disabled={queue.length < 2}>Spring over</Button>
        <Button className="min-h-9" icon={<ListFilter size={14} />} onClick={showAll}>Vis alle</Button>
        <button type="button" className="ml-auto text-xs text-muted-foreground" onClick={() => { try { sessionStorage.setItem(LATER, "1"); } catch { /* ok */ } setHidden(true); }}>Senere</button>
      </div>
    </section>
  );
}
