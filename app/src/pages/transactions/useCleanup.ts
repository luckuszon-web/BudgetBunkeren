import { useMemo } from "react";
import { findDuplicates, findRefunds } from "@/features/cleanup";
import { useFinance } from "@/features/finance-store";
import { useBillSuggestions } from "@/pages/budget/BillSuggestions";

/** Hvad der er at rydde op i: dubletter, returvarer og regninger, der kan fordeles. */
export function useCleanup() {
  const { state, derived } = useFinance();
  const prefs = state.data?.prefs;
  const bills = useBillSuggestions();
  const found = useMemo(() => {
    if (!derived || !state.data) return { dups: [], refunds: [] };
    const skip = new Set([...(prefs?.cleanupNo ?? []), ...(prefs?.ignoredTx ?? []).map((i) => `ign:${i}`)]);
    return { dups: findDuplicates(state.data.transactions, skip), refunds: findRefunds(state.data.transactions, derived.classifier, derived.salaryCategoryId, skip) };
  }, [derived, state.data, prefs]);
  const n = found.dups.length + found.refunds.length + bills.length;
  const parts = [found.dups.length && `${found.dups.length} mulige dubletter`, found.refunds.length && `${found.refunds.length} returvarer`,
    bills.length && `${bills.length} ${bills.length === 1 ? "regning" : "regninger"} der kan fordeles`].filter(Boolean) as string[];
  return { ...found, bills: bills.length, n, parts };
}
