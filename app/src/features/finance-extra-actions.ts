/**
 * Flere optimistiske handlinger til FinanceStore (adskilt, så storen holder sig kort):
 * Vælg flere, indtastede beløb og regningers hyppighed (fordeles i budgettet).
 */
import type { Dispatch, MutableRefObject } from "react";
import type { BillCadence } from "@/types/finance";
import { friendly } from "./friendly-error";
import { saveLocalPrefs, setLocalPin } from "./local-pins";
import { RepositoryError } from "@/services";
import type { FinanceAction, FinanceState, Toast, TxEditable } from "./finance-state";
import type { FinanceActions, FinanceServices } from "./finance-types";

interface Deps {
  svc: FinanceServices; stateRef: MutableRefObject<FinanceState>; dispatch: Dispatch<FinanceAction>;
  toast: (tone: Toast["tone"], text: string, action?: Toast["action"]) => void; actionsRef: MutableRefObject<FinanceActions | null>;
}
type Extra = Pick<FinanceActions, "patchMany" | "addManual" | "deleteManual" | "setBillCadence" | "setPinned" | "setPrefs">;

export function extraActions({ svc, stateRef, dispatch, toast, actionsRef }: Deps): Extra {
  // Indstillinger gemmes samlet lidt efter sidste ændring (fx mens man trækker kort rundt på Overblik)
  let prefsTimer: ReturnType<typeof setTimeout> | undefined, warned = false;
  const flushPrefs = () => {
    const p = stateRef.current.data?.prefs; if (!p) return;
    svc.repo.savePrefs(p).catch((e) => {
      if (e instanceof RepositoryError && e.code === "missing_migration") {
        if (!warned) toast("info", "Gemt på denne enhed. Kør databaseopdateringen (opdater.html), så det følger med på alle dine enheder.");
        warned = true;
      } else toast("error", friendly(e));
    });
  };
  /** Fortryd "Vælg flere": hver postering får sin gamle værdi igen (stille, uden ny besked). */
  const undoMany = async (prev: { id: string; previous: Partial<TxEditable> }[]) => {
    const a = actionsRef.current; if (!a) return;
    for (const p of prev) {
      if ("category_id" in p.previous) await a.setCategory(p.id, (p.previous.category_id as string | null) ?? null, { silent: true });
      if ("one_off" in p.previous) await a.setOneOff(p.id, !!p.previous.one_off, { silent: true });
    }
    toast("info", "Ændringen er fortrudt.");
  };
  return {
    setPrefs(patch) {
      const cur = stateRef.current.data?.prefs ?? {}, next = { ...cur, ...patch };
      dispatch({ type: "prefsSet", prefs: next });
      stateRef.current = { ...stateRef.current, data: stateRef.current.data ? { ...stateRef.current.data, prefs: next } : null };
      saveLocalPrefs(next);
      clearTimeout(prefsTimer); prefsTimer = setTimeout(flushPrefs, 700);
    },
    async patchMany(ids, patch) {
      const txs = (stateRef.current.data?.transactions ?? []).filter((t) => ids.includes(t.id) && !t.manual);
      if (!txs.length) return false;
      const full: Partial<TxEditable> = patch.category_id !== undefined ? { ...patch, category_source: patch.category_id ? "manual" : null } : { ...patch };
      const prev = txs.map((t) => ({ id: t.id, previous: Object.fromEntries(Object.keys(full).map((k) => [k, t[k as keyof TxEditable] ?? null])) as Partial<TxEditable> }));
      for (const t of txs) dispatch({ type: "txPatched", id: t.id, patch: full });
      try { const n = await svc.repo.saveTransactionsBulk(txs.map((t) => t.id), patch); toast("success", `${n} ${n === 1 ? "postering" : "posteringer"} opdateret.`, { label: "Fortryd", run: () => void undoMany(prev) }); return true; }
      catch (e) { for (const p of prev) dispatch({ type: "txReverted", id: p.id, previous: p.previous }); toast("error", friendly(e)); return false; }
    },
    async addManual(entry) {
      try { const saved = await svc.repo.saveManualEntry(entry); dispatch({ type: "manualAdded", entry: saved }); toast("success", "Beløbet er gemt."); return true; }
      catch (e) { toast("error", friendly(e).replace(" Ændringen er fortrudt.", "")); return false; }
    },
    async deleteManual(id) {
      const old = stateRef.current.data?.manualEntries.find((m) => m.id === id);
      if (!old) return false;
      dispatch({ type: "manualRemoved", id });
      try {
        await svc.repo.deleteTransaction(`manual-${id}`);
        const { id: _old, ...again } = old;
        toast("success", "Beløbet er slettet.", { label: "Fortryd", run: () => void actionsRef.current?.addManual(again) });
        return true;
      }
      catch (e) { dispatch({ type: "manualAdded", entry: old }); toast("error", friendly(e)); return false; }
    },
    /** Fremhæv en budgetpost (øverst under Budget). Mangler databaseopdatering 021, huskes det på enheden. */
    async setPinned(id: string, pinned: boolean) {
      const cat = stateRef.current.data?.categories.find((c) => c.id === id);
      if (!cat) return false;
      dispatch({ type: "categoryUpserted", category: { ...cat, pinned } });
      try { await svc.repo.saveCategory({ id, name: cat.name, kind: cat.kind, pinned }); setLocalPin(id, false); return true; }
      catch (e) {
        if (e instanceof RepositoryError && e.code === "missing_migration") {
          setLocalPin(id, pinned);
          toast("info", "Fremhævningen huskes på denne enhed. Kør databaseopdateringen (opdater.html), så den gælder på alle dine enheder.");
          return true;
        }
        dispatch({ type: "categoryUpserted", category: cat }); toast("error", friendly(e)); return false;
      }
    },
    async setBillCadence(key: string, cadence: BillCadence | null) {
      const prev = stateRef.current.data?.billCadences?.[key] ?? null;
      dispatch({ type: "billCadenceSet", key, cadence });
      try { await svc.repo.saveBillCadence(key, cadence); return true; }
      catch (e) { dispatch({ type: "billCadenceSet", key, cadence: prev }); toast("error", friendly(e)); return false; }
    },
  };
}
