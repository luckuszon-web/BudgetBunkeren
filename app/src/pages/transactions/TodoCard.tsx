import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, Sparkles, Tags, Wand2 } from "lucide-react";
import { CleanupDialog } from "./CleanupDialog";
import { RuleSuggestionList, useRuleSuggestions } from "./RuleSuggestions";
import { UncategorizedPanel, useUncategorizedQueue } from "./UncategorizedPanel";
import { useCleanup } from "./useCleanup";

type Key = "uncat" | "clean" | "rules";
interface Row { k: Key; icon: ReactNode; tone: string; title: string; hint: string; count: number }

/** "Til at ordne" øverst på Posteringer: mangler kategori, ryd op og forslag til regler samlet i én kompakt liste. */
export function TodoCard() {
  const queue = useUncategorizedQueue(), clean = useCleanup(), rules = useRuleSuggestions();
  const [open, setOpen] = useState<Key | null>(null), [cleanOpen, setCleanOpen] = useState(false);
  const rows: Row[] = [];
  if (queue.length) rows.push({ k: "uncat", icon: <Tags size={16} />, tone: "bg-warning/15 text-warning", count: queue.length,
    title: `${queue.length} ${queue.length === 1 ? "postering mangler" : "posteringer mangler"} kategori`, hint: "Sortér dem én ad gangen med forslag" });
  if (clean.n) rows.push({ k: "clean", icon: <Wand2 size={16} />, tone: "bg-accent text-accent-foreground", count: clean.n, title: "Ryd op", hint: clean.parts.join(", ") });
  if (rules.sug.length) rows.push({ k: "rules", icon: <Sparkles size={16} />, tone: "bg-accent text-accent-foreground", count: rules.sug.length,
    title: `${rules.sug.length} forslag til regler`, hint: "Lad appen give kategori automatisk" });
  if (!rows.length && !cleanOpen) return null;
  return (
    <>
      {rows.length > 0 && (
        <section aria-label="Til at ordne" className="mb-4 overflow-hidden rounded-2xl border border-border bg-card">
          <ul className="divide-y divide-border">
            {rows.map((r) => {
              const isOpen = open === r.k, dialog = r.k === "clean";
              return (
                <li key={r.k}>
                  <button type="button" aria-expanded={dialog ? undefined : isOpen} onClick={() => (dialog ? setCleanOpen(true) : setOpen(isOpen ? null : r.k))}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${r.tone}`}>{r.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{r.title}</span><span className="block truncate text-xs text-muted-foreground">{r.hint}</span></span>
                    {dialog ? <ChevronRight size={18} className="shrink-0 text-muted-foreground" /> : <ChevronDown size={18} className={`shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />}
                  </button>
                  {isOpen && <div className="px-4">{r.k === "uncat" ? <UncategorizedPanel queue={queue} /> : <div className="pb-2"><RuleSuggestionList {...rules} /></div>}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {cleanOpen && <CleanupDialog dups={clean.dups} refunds={clean.refunds} bills={clean.bills} onClose={() => setCleanOpen(false)} />}
    </>
  );
}
