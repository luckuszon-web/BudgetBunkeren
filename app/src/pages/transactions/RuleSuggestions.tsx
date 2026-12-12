import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { useFinance } from "@/features/finance-store";
import { ruleSuggestions } from "@/features/rule-suggestions";

const KEY = "ruleSugNo";
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]") as string[]; } catch { return []; } };

/** Forslag til regler ud fra dine egne valg ("netto" → Dagligvarer), minus dem du har sagt nej til. */
export function useRuleSuggestions() {
  const { state, derived } = useFinance();
  const [no, setNo] = useState(read);
  const sug = useMemo(() => (derived && state.data ? ruleSuggestions(state.data.transactions, derived.classifier, state.data.categories, state.data.rules, no) : []), [derived, state.data, no]);
  const dismiss = (id: string) => { const n = [...no, id]; setNo(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ok */ } };
  return { sug, dismiss };
}

/** Listen af forslag: "netto" → Dagligvarer  [Lav regel] ✕ */
export function RuleSuggestionList({ sug, dismiss }: ReturnType<typeof useRuleSuggestions>) {
  const { state, actions } = useFinance();
  return (
    <ul className="divide-y divide-border">
      {sug.map((g) => {
        const name = state.data?.categories.find((c) => c.id === g.categoryId)?.name ?? "?";
        return (
          <li key={g.keyword} className="flex items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1"><b>"{g.keyword}"</b> → {name}<span className="block text-xs text-muted-foreground">Du har gjort det {g.count} gange selv</span></span>
            <button type="button" aria-label={`Lav regel: ${g.keyword} → ${name}`} onClick={() => void actions.createRule(g.keyword, g.categoryId)}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground"><Check size={14} /> Lav regel</button>
            <button type="button" aria-label={`Nej tak: ${g.keyword}`} onClick={() => dismiss(`${g.keyword}|${g.categoryId}`)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><X size={16} /></button>
          </li>
        );
      })}
    </ul>
  );
}
