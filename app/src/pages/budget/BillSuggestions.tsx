import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Money } from "@/components/ui/Money";
import { CADENCE_LABEL, CADENCE_MONTHS } from "@/features/bill-spread";
import { suggestCadences } from "@/features/bill-suggest";
import { useFinance } from "@/features/finance-store";
import { currentMonth, monthName } from "@/lib/today";

/** Forslag: "Tryg ser ud til at komme hvert kvartal – fordel den?" (Fordel / Nej tak). */
export function useBillSuggestions() {
  const { state, derived } = useFinance();
  const no = state.data?.prefs?.cadenceNo;
  return useMemo(() => (derived ? suggestCadences(derived.rawTxs, derived.classifier, state.data?.billCadences ?? {}, currentMonth(), no ?? []) : []),
    [derived, state.data?.billCadences, no]);
}

export function BillSuggestions({ compact = false }: { compact?: boolean }) {
  const { state, actions } = useFinance();
  const list = useBillSuggestions();
  if (!list.length) return null;
  const dismiss = (key: string) => actions.setPrefs({ cadenceNo: [...(state.data?.prefs?.cadenceNo ?? []), key].slice(-500) });
  return (
    <div className={compact ? "" : "mb-3 rounded-xl border border-primary/40 bg-primary/5 p-3"}>
      {!compact && <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Sparkles size={14} className="text-primary" /> Skal de her fordeles over månederne?</p>}
      <ul className="divide-y divide-border">
        {list.map((s) => (
          <li key={s.key} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-0 flex-1 basis-40">
              <p className="truncate text-sm font-medium">{s.name}</p>
              <p className="text-xs text-muted-foreground">Ser ud til at komme hvert {CADENCE_LABEL[s.cadence]} · <Money value={s.amount} /> senest i {monthName(s.lastDate.slice(0, 7))}
                {" "}→ <Money value={s.amount / CADENCE_MONTHS[s.cadence]} />/md.</p>
            </div>
            <div className="flex gap-1.5">
              <Button onClick={() => dismiss(s.key)} aria-label={`Fordel ikke ${s.name}`}>Nej tak</Button>
              <Button variant="primary" onClick={() => void actions.setBillCadence(s.key, s.cadence)} aria-label={`Fordel ${s.name}`}>Fordel</Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
