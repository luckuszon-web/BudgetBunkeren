/**
 * Aktiekurser (Yahoo Finance via serverfunktionen `stocks` – kun symboler sendes, ingen personlige data).
 * Gemmes på enheden i 6 timer pr. aktie, så siden er hurtig og virker offline med de seneste tal.
 */
import { z } from "zod";
import { RepositoryError } from "./finance-repository";

export const ChartSchema = z.object({
  symbol: z.string().min(1).max(20), name: z.string().max(80).catch(""), currency: z.string().max(10).catch(""), exchange: z.string().max(60).catch(""),
  price: z.number().finite(), d: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(800), c: z.array(z.number().finite()).max(800),
}).refine((x) => x.d.length === x.c.length && x.c.length > 0);
export type StockChart = z.infer<typeof ChartSchema> & { fetchedAt: string };
export const HitSchema = z.object({ symbol: z.string().max(20), name: z.string().max(80), exchange: z.string().max(60).catch(""), type: z.string().max(20).catch("") });
export type StockHit = z.infer<typeof HitSchema>;

const KEY = "bb-stocks-v1", TTL = 6 * 3600e3;
type Store = Pick<Storage, "getItem" | "setItem">;

export function createStocksRepository(remote: (body: Record<string, unknown>) => Promise<unknown>, storage: Store | null = typeof localStorage === "undefined" ? null : localStorage, now = () => Date.now()) {
  const read = (): Record<string, StockChart> => { try { return JSON.parse(storage?.getItem(KEY) ?? "{}") as Record<string, StockChart>; } catch { return {}; } };
  const write = (m: Record<string, StockChart>) => { try { storage?.setItem(KEY, JSON.stringify(m)); } catch { /* fuld – så hentes de bare igen */ } };
  return {
    /** Kurser for symbolerne. Gemte tal bruges, hvis de er under 6 timer gamle – eller hvis serveren ikke svarer. */
    load: async (symbols: readonly string[], force = false): Promise<StockChart[]> => {
      const cache = read(), want = [...new Set(symbols)];
      const stale = want.filter((s) => force || !cache[s] || now() - Date.parse(cache[s]!.fetchedAt) > TTL);
      let error: unknown = null;
      if (stale.length) {
        try {
          const res = z.object({ charts: z.array(z.unknown()) }).parse(await remote({ action: "charts", symbols: stale }));
          const at = new Date(now()).toISOString();
          for (const raw of res.charts) { const p = ChartSchema.safeParse(raw); if (p.success) cache[p.data.symbol] = { ...p.data, fetchedAt: at }; }
          // Behold kun de seneste 120 aktier på enheden
          const keep = Object.values(cache).sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt)).slice(0, 120);
          write(Object.fromEntries(keep.map((c) => [c.symbol, c])));
        } catch (e) { error = e; }
      }
      const out = want.flatMap((s) => (cache[s] ? [cache[s]!] : []));
      if (!out.length && error) throw error instanceof RepositoryError ? error : new RepositoryError("Kunne ikke hente aktiekurser lige nu.", "network", error);
      return out;
    },
    search: async (q: string): Promise<StockHit[]> => {
      if (q.trim().length < 2) return [];
      const res = z.object({ hits: z.array(z.unknown()) }).parse(await remote({ action: "search", q: q.trim().slice(0, 40) }));
      return res.hits.flatMap((h) => { const p = HitSchema.safeParse(h); return p.success ? [p.data] : []; });
    },
  };
}
export type StocksRepository = ReturnType<typeof createStocksRepository>;
