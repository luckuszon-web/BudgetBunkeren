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
const A_COLS = "id, symbol, title, kind, rule, repeat, active, source, priority, reason, purpose, caveat, expires_at, last_fired_at, last_state, created_at";
const parseAll = <T,>(s: z.ZodType<T, z.ZodTypeDef, unknown>, rows: unknown[] | null) => (rows ?? []).flatMap((r) => { const p = s.safeParse(r); return p.success ? [p.data] : []; });
const blankWatch = (symbol: string): WatchItem => ({ symbol, name: "", currency: "", status: "interessant", note: "", buy_price: null, target_price: null, stop_loss: null, active: true, last_analysis: null, signal: null, created_at: new Date().toISOString() });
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
  const local = createLocalStockWatch(localKey);
  let useLocal = false;
  const missing = (e: unknown) => toRepositoryError(e).code === "missing_migration";
  return {
    load: async (): Promise<WatchData> => {
      const [w, a] = await Promise.all([sb.from("stock_watch").select(W_COLS).order("created_at"), sb.from("stock_alerts").select(A_COLS).order("created_at", { ascending: false })]);
      const err = w.error ?? a.error;
      if (err) { if (missing(err)) { useLocal = true; return local.load(); } throw toRepositoryError(err); }
      useLocal = false;
      return { watch: parseAll(WatchSchema, w.data), alerts: parseAll(AlertSchema, a.data), local: false };
    },
    saveWatch: async (d: WatchDraft): Promise<WatchItem> => {
      if (useLocal) return local.saveWatch(d);
      const { data, error } = await sb.from("stock_watch").upsert({ ...d, updated_at: new Date().toISOString() }, { onConflict: "user_id,symbol" }).select(W_COLS).single();
      if (error) throw toRepositoryError(error);
      return WatchSchema.parse(data);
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
