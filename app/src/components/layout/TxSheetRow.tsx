import { useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { ArrowRightLeft } from "lucide-react";
import { Money } from "@/components/ui/Money";
import { displayName } from "@/lib/display-name";
import { CategorySelect } from "@/pages/transactions/CategorySelect";
import type { Category, Transaction } from "@/types/finance";

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Én postering i bundarket. Tryk → "Flyt til" med budgetposterne som knapper (fremhævede først)
 * og evt. "flyt også de N andre fra samme sted".
 */
export function TxSheetRow({ t, catId, categories, open, onToggle, siblings, onMove }: {
  t: Transaction; catId: string | null; categories: readonly Category[]; open: boolean; onToggle: () => void;
  siblings: number; onMove: (categoryId: string, all: boolean) => void;
}) {
  const [all, setAll] = useState(false);
  const movable = !t.manual && !t.splitOf, who = displayName(t), out = t.amount < 0;
  const targets = categories.filter((c) => c.id !== catId && (out ? c.kind === "expense" && c.monthly_budget > 0 : c.kind === "income"))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.name.localeCompare(b.name, "da"));
  const cur = categories.find((c) => c.id === catId);
  return (
    <li className="py-1">
      <button type="button" disabled={!movable} onClick={onToggle} aria-expanded={movable ? open : undefined}
        aria-label={movable ? `Flyt ${who} ${day(t.date)}` : undefined}
        className={`flex w-full items-center justify-between gap-3 rounded-lg px-1 py-1.5 text-left text-sm ${movable ? "hover:bg-accent" : ""} ${open ? "bg-accent" : ""}`}>
        <span className="min-w-0">
          <span className="block truncate">{who}</span>
          <span className="text-xs text-muted-foreground">{day(t.date)}{t.notes ? ` · ${t.notes}` : ""}{t.splitOf && !t.spreadOf ? " · delt op" : ""}{t.spreadPart ? ` · fordelt ${t.spreadPart}` : ""}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <Money value={t.amount} signed className={t.amount > 0 ? "text-success" : ""} />
          {movable && <ArrowRightLeft size={14} className="text-muted-foreground" aria-hidden />}
        </span>
      </button>
      {open && movable && (
        <div className="mb-2 mt-1 rounded-xl border border-border p-3">
          <p className="mb-2 text-xs text-muted-foreground">Flyt fra <b className="text-foreground">{cur?.name ?? "Uden kategori"}</b> til:</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Flyt til">
            {targets.slice(0, 12).map((c) => (
              <button key={c.id} type="button" onClick={() => onMove(c.id, all)} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:bg-accent">
                <CategoryIcon category={c} inline />{c.name}
              </button>
            ))}
            <CategorySelect categories={categories.filter((c) => c.id !== catId)} value={null} emptyLabel="Anden …" aria-label={`Anden kategori til ${who}`}
              onChange={(id) => { if (id) onMove(id, all); }} className="max-w-40 rounded-full py-1.5" />
          </div>
          {siblings > 1 && (
            <label className="mt-2 flex items-center gap-2 text-xs">
              <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
              Flyt også de {siblings - 1} andre fra {who} på listen
            </label>
          )}
        </div>
      )}
    </li>
  );
}
