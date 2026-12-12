import { useMemo, useState } from "react";
import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { findDuplicates, findRefunds } from "@/features/cleanup";
import { useFinance } from "@/features/finance-store";
import { useBillSuggestions } from "@/pages/budget/BillSuggestions";
import { CleanupDialog } from "./CleanupDialog";

/** Lille bjælke øverst på Posteringer, når der er noget at rydde op i. */
export function CleanupCard() {
  const { state, derived } = useFinance();
  const prefs = state.data?.prefs;
  const [open, setOpen] = useState(false);
  const bills = useBillSuggestions();
  const found = useMemo(() => {
    if (!derived || !state.data) return { dups: [], refunds: [] };
    const skip = new Set([...(prefs?.cleanupNo ?? []), ...(prefs?.ignoredTx ?? []).map((i) => `ign:${i}`)]);
    return { dups: findDuplicates(state.data.transactions, skip), refunds: findRefunds(state.data.transactions, derived.classifier, derived.salaryCategoryId, skip) };
  }, [derived, state.data, prefs]);
  const n = found.dups.length + found.refunds.length + bills.length;
  if (!n && !open) return null;
  const parts = [found.dups.length && `${found.dups.length} mulige dubletter`, found.refunds.length && `${found.refunds.length} returvarer`, bills.length && `${bills.length} regninger der kan fordeles`].filter(Boolean);
  return (
    <>
      <section aria-label="Ryd op" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-3">
        <Wand2 size={18} className="shrink-0 text-primary" />
        <p className="min-w-0 flex-1 basis-48 text-sm"><b>Ryd op:</b> {parts.join(", ") || "alt klaret"}</p>
        <Button variant="primary" onClick={() => setOpen(true)}>Gennemgå</Button>
      </section>
      {open && <CleanupDialog dups={found.dups} refunds={found.refunds} bills={bills.length} onClose={() => setOpen(false)} />}
    </>
  );
}
