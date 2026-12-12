/**
 * Smart Watchlist – fælles tilstand for alle aktiesider (Aktier, Find aktier, analyse, watchlist).
 * Hentes én gang pr. services-objekt og deles via useSyncExternalStore; ændringer gemmes straks via repository.
 * Flytter gamle "Dine aktier" (prefs.stockWatch) over i watchlisten første gang.
 */
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { StockWatchRepository, WatchData } from "@/services/stock-watch-repository";
import type { AlertDraft, StockAlert, WatchDraft, WatchItem } from "@/services/schemas-stock-watch";
import { useServices } from "./services-context";
import { markOf, markStep, type MarkKind } from "./stock-marks";

interface Store { data: WatchData | null; error: string | null; loading: Promise<void> | null; subs: Set<() => void> }
const stores = new WeakMap<object, Store>();
const storeOf = (repo: object) => { let s = stores.get(repo); if (!s) { s = { data: null, error: null, loading: null, subs: new Set() }; stores.set(repo, s); } return s; };
const emit = (s: Store) => s.subs.forEach((f) => f());
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

function load(repo: StockWatchRepository, s: Store, force = false) {
  if (s.loading || (s.data && !force)) return s.loading;
  s.loading = repo.load().then((d) => { s.data = d; s.error = null; }, (e) => { s.error = msg(e); }).finally(() => { s.loading = null; emit(s); });
  return s.loading;
}

export function useStockWatch(legacy?: { symbols: readonly string[]; clear: () => void }) {
  const repo = useServices().stockWatch, s = storeOf(repo);
  const snap = useSyncExternalStore((f) => { s.subs.add(f); return () => s.subs.delete(f); }, () => s.data);
  useEffect(() => { void load(repo, s); }, [repo, s]);
  const set = (fn: (d: WatchData) => WatchData) => { if (s.data) { s.data = fn(s.data); emit(s); } };

  // Gamle "Dine aktier" (prefs.stockWatch) flyttes over én gang
  const legacyKey = legacy?.symbols.join(",") ?? "";
  useEffect(() => {
    if (!snap || !legacy || !legacy.symbols.length) return;
    const add = legacy.symbols.filter((x) => !snap.watch.some((w) => w.symbol === x));
    void (async () => {
      for (const symbol of add) { try { const it = await repo.saveWatch({ symbol }); set((d) => ({ ...d, watch: [...d.watch.filter((w) => w.symbol !== symbol), it] })); } catch { return; } }
      if (!snap.local) legacy.clear();
    })();
  }, [!!snap, legacyKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveWatch = useCallback(async (d: WatchDraft): Promise<WatchItem> => {
    const it = await repo.saveWatch(d);
    set((x) => ({ ...x, watch: x.watch.some((w) => w.symbol === it.symbol) ? x.watch.map((w) => (w.symbol === it.symbol ? it : w)) : [...x.watch, it] }));
    return it;
  }, [repo]); // eslint-disable-line react-hooks/exhaustive-deps
  const removeWatch = useCallback(async (symbol: string) => {
    await repo.removeWatch(symbol);
    set((x) => ({ ...x, watch: x.watch.filter((w) => w.symbol !== symbol), alerts: x.alerts.filter((a) => a.symbol !== symbol) }));
  }, [repo]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveAlert = useCallback(async (d: AlertDraft): Promise<StockAlert> => {
    const a = await repo.saveAlert(d);
    set((x) => ({ ...x, alerts: [a, ...x.alerts.filter((y) => y.id !== a.id)] }));
    return a;
  }, [repo]); // eslint-disable-line react-hooks/exhaustive-deps
  const removeAlert = useCallback(async (id: string) => { await repo.removeAlert(id); set((x) => ({ ...x, alerts: x.alerts.filter((a) => a.id !== id) })); }, [repo]); // eslint-disable-line react-hooks/exhaustive-deps

  const watch = snap?.watch ?? [], alerts = snap?.alerts ?? [];
  return {
    ready: !!snap, error: snap ? null : s.error, local: !!snap?.local, watch, alerts,
    symbols: watch.map((w) => w.symbol), has: (sym: string) => watch.some((w) => w.symbol === sym), item: (sym: string) => watch.find((w) => w.symbol === sym) ?? null,
    alertsFor: (sym: string) => alerts.filter((a) => a.symbol === sym),
    /** Ejet / Watchlist / Stjerne for en aktie. */
    mark: (sym: string) => markOf(watch.find((w) => w.symbol === sym)),
    /** Slå én markering til/fra (Ejet og Watchlist udelukker hinanden). Fjernes den sidste, slettes aktien og dens alarmer. */
    setMark: async (sym: string, kind: MarkKind, on: boolean, meta?: { name?: string; currency?: string }) => {
      const step = markStep(watch.find((w) => w.symbol === sym) ?? null, kind, on, sym, meta);
      if (!step) return;
      if ("remove" in step) return removeWatch(sym);
      await saveWatch(step.save);
      if (step.dropAlerts) for (const a of alerts.filter((x) => x.symbol === sym)) await removeAlert(a.id);
    },
    /** Hurtig "Følg" (Watchlist) – rører ikke ejede aktier. */
    toggle: async (sym: string, meta?: { name?: string; currency?: string }) => {
      const m = markOf(watch.find((w) => w.symbol === sym)), step = m.owned ? null : markStep(watch.find((w) => w.symbol === sym) ?? null, "watch", !m.watch, sym, meta);
      if (!step) return; if ("remove" in step) return removeWatch(sym); await saveWatch(step.save);
    },
    saveWatch, removeWatch, saveAlert, removeAlert, reload: () => load(repo, s, true),
  };
}
export type StockWatchApi = ReturnType<typeof useStockWatch>;
