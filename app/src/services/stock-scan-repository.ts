/**
 * Nattens scanning til "Find aktier" (databaseopdatering 026, tabellen stock_scan – offentlige kursdata, kun læsning).
 * Mangler opdateringen, eller er tabellen tom, returneres null, og appen scanner selv som før.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { toRepositoryError } from "./finance-repository";

const num = z.coerce.number().finite().nullish().transform((v) => v ?? null);
export const ScanRowSchema = z.object({
  symbol: z.string().regex(/^[A-Za-z0-9.\-^=]{1,20}$/), region: z.string().catch(""), name: z.string().nullish().transform((v) => v ?? ""),
  currency: z.string().nullish().transform((v) => v ?? ""), exchange: z.string().nullish().transform((v) => v ?? ""),
  price: num, bar: z.string().nullish().transform((v) => v ?? null), change1d: num, change1m: num, change1y: num, from_high: num, rsi: num,
  score: z.coerce.number().int().min(0).max(100), trend: z.enum(["op", "ned", "blandet"]).catch("blandet"), vol_ratio: num, updated_at: z.string().catch(""),
});
export type ScanRow = z.infer<typeof ScanRowSchema>;
const COLS = "symbol, region, name, currency, exchange, price, bar, change1d, change1m, change1y, from_high, rsi, score, trend, vol_ratio, updated_at";

export function createStockScanRepository(sb: SupabaseClient) {
  return {
    /** Alle scannede aktier med score (uden historik). Null = ingen natlig scanning endnu. */
    list: async (): Promise<ScanRow[] | null> => {
      const { data, error } = await sb.from("stock_scan").select(COLS).not("score", "is", null).limit(3000);
      if (error) { if (toRepositoryError(error).code === "missing_migration") return null; throw toRepositoryError(error); }
      const rows = (data ?? []).flatMap((r) => { const p = ScanRowSchema.safeParse(r); return p.success ? [p.data] : []; });
      return rows.length ? rows : null;
    },
  };
}
export type StockScanRepository = ReturnType<typeof createStockScanRepository>;
