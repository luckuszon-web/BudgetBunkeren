/**
 * Scannede kvitteringer (databaseopdatering 024, tabellen receipt_scans – kun egne rækker).
 * Mangler opdateringen, gemmes de kun på denne enhed (localStorage), så funktionen virker alligevel.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { toRepositoryError } from "./finance-repository";
import { ReceiptItemSchema, type ReceiptRead, type ReceiptScan } from "./schemas-receipts";

const Row = z.object({
  id: z.union([z.string(), z.number()]).transform(String), tx_id: z.string().nullish().transform((v) => v ?? null),
  store: z.string().nullish().transform((v) => v ?? ""), scan_date: z.string().nullish().transform((v) => v ?? ""),
  total: z.coerce.number().catch(0), items: z.array(ReceiptItemSchema).catch([]), created_at: z.string().catch(""),
});
const toScan = (r: z.infer<typeof Row>): ReceiptScan => ({ id: r.id, tx_id: r.tx_id, store: r.store, date: r.scan_date, total: r.total, items: r.items, created: r.created_at });
const LocalList = z.array(z.object({ id: z.string(), tx_id: z.string().nullable(), store: z.string(), date: z.string(), total: z.number(), items: z.array(ReceiptItemSchema), created: z.string() })).catch([]);

/** Lager på enheden (bruges uden databaseopdateringen og i demotilstand). */
export function createLocalReceiptScans(key: string) {
  const read = (): ReceiptScan[] => { try { return LocalList.parse(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { return []; } };
  const write = (l: ReceiptScan[]) => { try { localStorage.setItem(key, JSON.stringify(l)); } catch { /* fuld */ } };
  return {
    list: async () => read(),
    save: async (r: ReceiptRead, txId: string | null): Promise<ReceiptScan> => {
      const scan = { ...r, id: `l${Date.now()}`, tx_id: txId, created: new Date().toISOString() };
      write([scan, ...read()].slice(0, 500)); return scan;
    },
    remove: async (id: string) => write(read().filter((s) => s.id !== id)),
  };
}

export function createReceiptScansRepository(sb: SupabaseClient, localKey = "bb-receipt-scans") {
  const local = createLocalReceiptScans(localKey);
  const missing = (e: unknown) => toRepositoryError(e).code === "missing_migration";
  return {
    list: async (): Promise<ReceiptScan[]> => {
      const { data, error } = await sb.from("receipt_scans").select("id, tx_id, store, scan_date, total, items, created_at").order("created_at", { ascending: false }).limit(1000);
      if (error) { if (missing(error)) return local.list(); throw toRepositoryError(error); }
      const remote = (data ?? []).map((d) => Row.safeParse(d)).flatMap((p) => (p.success ? [toScan(p.data)] : []));
      return [...remote, ...(await local.list())];
    },
    save: async (r: ReceiptRead, txId: string | null): Promise<ReceiptScan> => {
      const row = { tx_id: txId, store: r.store, scan_date: r.date || null, total: r.total, items: r.items };
      const { data, error } = await sb.from("receipt_scans").insert(row).select("id, tx_id, store, scan_date, total, items, created_at").single();
      if (error) { if (missing(error)) return local.save(r, txId); throw toRepositoryError(error); }
      return toScan(Row.parse(data));
    },
    remove: async (id: string): Promise<void> => {
      if (id.startsWith("l")) return local.remove(id);
      const { error } = await sb.from("receipt_scans").delete().eq("id", Number(id));
      if (error) throw toRepositoryError(error);
    },
  };
}
export type ReceiptScansRepository = ReturnType<typeof createReceiptScansRepository>;
