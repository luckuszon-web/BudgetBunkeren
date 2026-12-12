import { CheckSquare, X } from "lucide-react";
import type { Category } from "@/types/finance";
import { CategorySelect } from "./CategorySelect";

/** Bjælke nederst i "Vælg flere": giv kategori eller engangskøb til alle valgte. */
export function SelectionBar({ count, total, categories, onAll, onCategory, onOneOff, onClose, potName, onPot }: {
  count: number; total: number; categories: readonly Category[];
  onAll: () => void; onCategory: (id: string | null) => void; onOneOff: (v: boolean) => void; onClose: () => void;
  /** Navnet på din fælles post (hvis du har en) og handlingen "læg de valgte udgifter i den". */
  potName?: string | null; onPot?: () => void;
}) {
  const btn = "shrink-0 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-medium disabled:opacity-50";
  return (
    <div role="region" aria-label="Valgte posteringer" className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-3 md:bottom-4 md:left-60">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-3 shadow-xl">
        <div className="mb-2 flex items-center gap-3">
          <span className="text-sm font-semibold">{count} valgt</span>
          <button type="button" onClick={onAll} className="flex items-center gap-1 text-sm text-primary"><CheckSquare size={14} />{count === total ? "Fravælg alle" : `Vælg alle ${total}`}</button>
          <button type="button" aria-label="Luk Vælg flere" onClick={onClose} className="ml-auto rounded-full p-1.5 text-muted-foreground hover:bg-muted"><X size={18} /></button>
        </div>
        <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 pb-0.5">
          <CategorySelect categories={categories} value={null} emptyLabel="Giv kategori …" aria-label="Giv de valgte kategori" disabled={!count}
            onChange={(id) => id && onCategory(id)} className="shrink-0 rounded-full py-2" />
          <button type="button" className={btn} disabled={!count} onClick={() => onOneOff(true)}>Engangskøb</button>
          <button type="button" className={btn} disabled={!count} onClick={() => onOneOff(false)}>Ikke engangskøb</button>
          {potName && onPot && <button type="button" className={btn} disabled={!count} onClick={onPot}>Læg i {potName}</button>}
        </div>
      </div>
    </div>
  );
}
