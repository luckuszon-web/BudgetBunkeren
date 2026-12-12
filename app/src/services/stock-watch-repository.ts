/**
 * Smart Watchlist (databaseopdatering 025: stock_watch + stock_alerts – kun egne rækker).
 * Serveren tjekker alarmerne efter børsernes lukning og sender push. Mangler opdateringen, gemmes listen kun
 * på denne enhed (localStorage), og alarmerne tjekkes ikke automatisk – `local: true` fortæller UI'et det.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { toRepositoryError } from "./finance-repository";
import { AlertSchema, WatchSchema, type AlertDraft, type StockAlert, type WatchDraft, type WatchItem } from "./schemas-stock-watch";

export interface WatchData { watch: WatchItem[]; alerts: StockAlert[]; local: boolean }
const W_COLS = "symbol, name, currency, status, note, buy_price, target_price, stop_loss, active, last_analysis, signal, created_at";
/** Med databaseopdatering 027: stjerne, ugentlig rapport og "slå rapporten fra". */
const W_COLS_27 = W_COLS + ", starred, report_muted, report";
const EXTRA = ["starred", "report_muted"] as const;
const A_COLS = "id, symbol, title, kind, rule, repeat, active, source, priority, reason, purpose, caveat, expires_at, last_fired_at, last_state, created_at";
const parseAll = <T,>(s: z.ZodType<T, z.ZodTypeDef, unknown>, rows: unknown[] | null) => (rows ?? []).flatMap((r) => { const p = s.safeParse(r); return p.success ? [p.data] : []; });
const blankWatch = (symbol: string): WatchItem => ({ symbol, name: "", currency: "", status: "interessant", note: "", buy_price: null, target_price: null, stop_loss: null, active: true, last_analysis: null, signal: null, created_at: new Date().toISOString(), starred: false, report_muted: false, report: null });
/** Uden 027 huskes stjerne/"rapport fra" på enheden (pr. aktie). */
function extras(key: string) {
  const read = (): Record<string, { starred?: boolean; report_muted?: boolean }> => { try { return JSON.parse(localStorage.getItem(key) ?? "{}") ?? {}; } catch { return {}; } };
  return {
    apply: (w: WatchItem): WatchItem => { const x = read()[w.symbol]; return x ? { ...w, starred: !!x.starred, report_muted: !!x.report_muted } : w; },
    save: (d: WatchDraft) => {
      if (!EXTRA.some((k) => k in d)) return;
      const all = read(), cur = all[d.symbol] ?? {};
      for (const k of EXTRA) if (k in d) cur[k] = !!d[k];
      try { localStorage.setItem(key, JSON.stringify({ ...all, [d.symbol]: cur })); } catch { /* fuld */ }
    },
  };
}
const alertRow = (a: AlertDraft) => ({ symbol: a.symbol, title: a.title.slice(0, 120), kind: a.kind, rule: a.rule, repeat: a.repeat, active: a.active ?? true, source: a.source ?? "manual",
  priority: a.priority ?? "normal", reason: (a.reason ?? "").slice(0, 500), purpose: (a.purpose ?? "").slice(0, 300), caveat: (a.caveat ?? "").slice(0, 300), expires_at: a.expires_at ?? null });

/** Lager på enheden (uden databaseopdateringen og i demotilstand). */
export function createLocalStockWatch(key: string) {
  const Store = z.object({ watch: z.array(z.unknown()).catch([]), alerts: z.array(z.unknown()).catch([]) }).catch({ watch: [], alerts: [] });
  const read = () => { try { const s = Store.parse(JSON.parse(localStorage.getItem(key) ?? "{}")); return { watch: parseAll(WatchSchema, s.watch), alerts: parseAll(AlertSchema, s.alerts) }; } catch { return { watch: [], alerts: [] }; } };
  const write = (s: { watch: WatchItem[]; alerts: StockAlert[] }) => { try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* fuld */ } };
  return {
    load: async (): Promise<WatchData> => ({ ...read(), local: true }),
    saveWatch: async (d: WatchDraft): Promise<WatchItem> => {
      const s = read(), old = s.watch.find((w) => w.symbol === d.symbol), item = WatchSchema.parse({ ...(old ?? blankWatch(d.symbol)), ...d });
      write({ ...s, watch: [item, ...s.watch.filter((w) => w.symbol !== d.symbol)].slice(0, 100) }); return item;
    },
    removeWatch: async (symbol: string) => { const s = read(); write({ watch: s.watch.filter((w) => w.symbol !== symbol), alerts: s.alerts.filter((a) => a.symbol !== symbol) }); },
    saveAlert: async (d: AlertDraft): Promise<StockAlert> => {
      const s = read(), old = s.alerts.find((a) => a.id === d.id);
      const a = AlertSchema.parse({ ...old, ...alertRow(d), id: d.id ?? `l${Date.now()}${Math.floor(Math.random() * 1000)}`, last_state: old?.last_state ?? null, last_fired_at: old?.last_fired_at ?? null, created_at: old?.created_at ?? new Date().toISOString() });
      write({ ...s, alerts: [a, ...s.alerts.filter((x) => x.id !== a.id)].slice(0, 300) }); return a;
    },
    removeAlert: async (id: string) => { const s = read(); write({ ...s, alerts: s.alerts.filter((a) => a.id !== id) }); },
  };
}

export function createStockWatchRepository(sb: SupabaseClient, localKey = "bb-stock-watch") {
  const local = createLocalStockWatch(localKey), extra = extras(`${localKey}-extra`);
  let useLocal = false, v27 = true;
  const missing = (e: unknown) => toRepositoryError(e).code === "missing_migration";
  return {
    load: async (): Promise<WatchData> => {
      const watchQ = (cols: string) => sb.from("stock_watch").select(cols).order("created_at");
      let [w, a] = await Promise.all([watchQ(W_COLS_27), sb.from("stock_alerts").select(A_COLS).order("created_at", { ascending: false })]);
      v27 = !w.error;
      if (w.error && missing(w.error)) w = await watchQ(W_COLS);
      const err = w.error ?? a.error;
      if (err) { if (missing(err)) { useLocal = true; return local.load(); } throw toRepositoryError(err); }
      useLocal = false;
      const watch = parseAll(WatchSchema, w.data as unknown[] | null);
      return { watch: v27 ? watch : watch.map(extra.apply), alerts: parseAll(AlertSchema, a.data), local: false };
    },
    saveWatch: async (d: WatchDraft): Promise<WatchItem> => {
      if (useLocal) return local.saveWatch(d);
      const row: Record<string, unknown> = { ...d, updated_at: new Date().toISOString() };
      if (!v27) { extra.save(d); for (const k of EXTRA) delete row[k]; }
      const { data, error } = await sb.from("stock_watch").upsert(row, { onConflict: "user_id,symbol" }).select(v27 ? W_COLS_27 : W_COLS).single();
      if (error) throw toRepositoryError(error);
      const it = WatchSchema.parse(data);
      return v27 ? it : extra.apply(it);
    },
    removeWatch: async (symbol: string): Promise<void> => {
      if (useLocal) return local.removeWatch(symbol);
      const r1 = await sb.from("stock_alerts").delete().eq("symbol", symbol);
      if (r1.error) throw toRepositoryError(r1.error);
      const r2 = await sb.from("stock_watch").delete().eq("symbol", symbol);
      if (r2.error) throw toRepositoryError(r2.error);
    },
    saveAlert: async (d: AlertDraft): Promise<StockAlert> => {
      if (useLocal) return local.saveAlert(d);
      // Ændret regel → glem tidligere tilstand, så en "krydser"-alarm vurderes forfra
      const row = d.id ? { ...alertRow(d), last_state: null } : alertRow(d);
      const q = d.id ? sb.from("stock_alerts").update(row).eq("id", Number(d.id)) : sb.from("stock_alerts").insert(row);
      const { data, error } = await q.select(A_COLS).single();
      if (error) throw toRepositoryError(error);
      return AlertSchema.parse(data);
    },
    removeAlert: async (id: string): Promise<void> => {
      if (useLocal || id.startsWith("l")) return local.removeAlert(id);
      const { error } = await sb.from("stock_alerts").delete().eq("id", Number(id));
      if (error) throw toRepositoryError(error);
    },
  };
}
export type StockWatchRepository = ReturnType<typeof createStockWatchRepository>;
