import { memo, useRef } from "react";
import { Check, Loader2, Sparkles, StickyNote, Tags } from "lucide-react";
import { SwipeRow } from "@/components/ui/SwipeRow";
import { Money } from "@/components/ui/Money";
import type { Classifier } from "@/lib/finance-engine";
import type { Transaction } from "@/types/finance";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { displayName } from "@/lib/display-name";

export const fmtDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", timeZone: "UTC" });

export interface RowHandlers {
  onOpen: (t: Transaction) => void;
  onToggle: (t: Transaction) => void;
  /** Langt tryk: start "Vælg" med denne postering valgt. */
  onLongPress: (t: Transaction) => void;
  /** Strøg til venstre / tryk på ikonet: hurtigt valg af kategori. */
  onQuickCategory: (t: Transaction) => void;
  /** Strøg til højre: engangskøb til/fra. */
  onOneOff: (t: Transaction) => void;
  /** Posteringer, der ikke tæller med (dubletter). */
  ignored?: ReadonlySet<string>;
}

/** Én postering som i en bank-app: ikon (tryk = skift kategori), navn og kategori, beløb. Tryk = detaljer, langt tryk = vælg flere. */
export const TransactionRow = memo(function TransactionRow({ t, classifier, splitCount, saving, selectMode, selected, showDate, h }: {
  t: Transaction; classifier: Classifier; splitCount: number; saving: boolean; selectMode: boolean; selected: boolean;
  /** Vis datoen i rækken (når listen ikke er delt op i dage). */ showDate: boolean;
  /** Egne butiksnavne – med som prop, så rækken tegnes igen, når et navn rettes. */ names?: unknown; h: RowHandlers;
}) {
  const kind = classifier.kindOf(t), cat = classifier.effCat(t), catName = classifier.catById(cat)?.name;
  const muted = kind === "transfer" || kind === "oneoff" || kind === "ignore";
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null), fired = useRef(false);
  const press = () => { fired.current = false; if (selectMode || t.manual) return; timer.current = setTimeout(() => { fired.current = true; h.onLongPress(t); }, 550); };
  const cancel = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const canSelect = selectMode && !t.manual;
  const tags = [splitCount > 0 && `delt i ${splitCount + 1}`, t.one_off && "engangskøb", t.manual && "indtastet", h.ignored?.has(t.id) && "tæller ikke (dublet)"].filter(Boolean) as string[];
  return (
    <SwipeRow disabled={t.manual || selectMode}
      left={{ label: "Kategori", icon: <Tags size={16} />, tone: "bg-primary text-primary-foreground", run: () => h.onQuickCategory(t) }}
      right={{ label: t.one_off ? "Ikke engangskøb" : "Engangskøb", icon: <Sparkles size={16} />, tone: "bg-accent text-accent-foreground", run: () => h.onOneOff(t) }}
      innerClass={`flex items-center gap-3 rounded-xl px-2 py-2.5 ${selected ? "bg-accent" : ""}`}>
      {canSelect ? (
        <button type="button" role="checkbox" aria-checked={selected} aria-label={`Vælg ${t.text}`} onClick={() => h.onToggle(t)}
          className={`grid size-10 shrink-0 place-items-center rounded-full border-2 ${selected ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
          {selected && <Check size={18} />}
        </button>
      ) : (
        <button type="button" disabled={t.manual || selectMode} onClick={() => h.onQuickCategory(t)} aria-label={`Skift kategori for ${t.text}`}
          className={`grid size-10 shrink-0 place-items-center rounded-full ${cat ? "bg-muted" : "border border-dashed border-warning text-warning"}`}>
          {cat ? <CategoryIcon category={classifier.catById(cat) ?? { id: cat }} /> : <Tags size={16} />}
        </button>
      )}
      <button type="button" className="min-w-0 flex-1 select-none text-left [-webkit-touch-callout:none]"
        onPointerDown={press} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel} onContextMenu={(e) => { if (!selectMode) e.preventDefault(); }}
        onClick={() => { if (fired.current) { fired.current = false; return; } if (canSelect) h.onToggle(t); else h.onOpen(t); }}>
        <p className={`truncate text-[15px] font-medium ${muted ? "text-muted-foreground" : ""}`} title={t.text}>{t.manual ? t.text : displayName(t)}</p>
        <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground">
          {showDate && <span className="shrink-0">{fmtDate(t.date)} ·</span>}
          <span className={`truncate ${cat ? "" : "text-warning"}`}>{catName ?? "Uden kategori"}{tags.length ? ` · ${tags.join(" · ")}` : ""}</span>
          {t.notes && <StickyNote size={12} className="shrink-0" aria-label="Har note" />}
          {saving && <Loader2 size={12} className="shrink-0 animate-spin" aria-label="Gemmer" />}
        </p>
      </button>
      <Money value={t.amount} signed className={`shrink-0 text-right text-[15px] font-semibold num ${t.amount > 0 ? "text-success" : muted ? "text-muted-foreground" : ""}`} />
    </SwipeRow>
  );
});
