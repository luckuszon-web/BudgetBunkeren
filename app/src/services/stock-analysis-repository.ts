/**
 * "Fuld analyse" af en aktie: regnskab + nyheder (Yahoo via serverfunktionen `stocks`, gemt 12 timer) og AI-vurderingen
 * (serverfunktionen `advisor`, mode "stock" – kun offentlige data sendes). Færdige analyser gemmes på enheden (højst 30),
 * så aktier kan sammenlignes på point.
 */
import { z } from "zod";
import { AiStockSchema, AnalysisDataSchema, SavedAnalysisSchema, type AiStock, type AnalysisData, type SavedAnalysis } from "./schemas-stocks";

const DATA_KEY = "bb-stock-data-v2", SAVED_KEY = "bb-stock-analyses", TTL = 12 * 3600e3;
type Store = Pick<Storage, "getItem" | "setItem">;

export function createStockAnalysisRepository(
  remote: (body: Record<string, unknown>) => Promise<unknown>, analyze: (data: unknown) => Promise<unknown>,
  storage: Store | null = typeof localStorage === "undefined" ? null : localStorage, now = () => Date.now(),
) {
  const read = <T,>(key: string, fallback: T): T => { try { return (JSON.parse(storage?.getItem(key) ?? "null") as T) ?? fallback; } catch { return fallback; } };
  const write = (key: string, v: unknown) => { try { storage?.setItem(key, JSON.stringify(v)); } catch { /* fuld */ } };
  return {
    /** Regnskabstal, nyheder, 10 års ugekurser med udbytte og valutakurs for én aktie. */
    data: async (symbol: string, name: string, currency: string, force = false): Promise<AnalysisData> => {
      const cache = read<Record<string, { at: number; data: unknown }>>(DATA_KEY, {});
      const hit = cache[symbol];
      if (!force && hit && now() - hit.at < TTL) { const p = AnalysisDataSchema.safeParse(hit.data); if (p.success) return p.data; }
      const data = AnalysisDataSchema.parse(await remote({ action: "analysis", symbol, name, currency }));
      const keep = Object.entries({ ...cache, [symbol]: { at: now(), data } }).sort((a, b) => b[1].at - a[1].at).slice(0, 20);
      write(DATA_KEY, Object.fromEntries(keep));
      return data;
    },
    /** AI-vurdering (tager typisk 30-90 sekunder). */
    analyze: async (payload: unknown): Promise<AiStock> => AiStockSchema.parse(await analyze(payload)),
    list: (): SavedAnalysis[] => z.array(z.unknown()).catch([]).parse(read(SAVED_KEY, [])).flatMap((x) => { const p = SavedAnalysisSchema.safeParse(x); return p.success ? [p.data] : []; }),
    save(a: SavedAnalysis) { write(SAVED_KEY, [a, ...this.list().filter((x) => x.symbol !== a.symbol)].slice(0, 30)); },
    remove(symbol: string) { write(SAVED_KEY, this.list().filter((x) => x.symbol !== symbol)); },
  };
}
export type StockAnalysisRepository = ReturnType<typeof createStockAnalysisRepository>;
