/**
 * Posteringer, der stadig mangler kategori – én ad gangen med forslag (Posteringer øverst).
 * Forslag: kategorier, du har givet lignende posteringer (samme ord), og ellers dine mest brugte i samme retning.
 */
import type { Category, Transaction } from "@/types/finance";
import { groupKey, type Classifier } from "@/lib/finance-engine";

/** For bredt ord til en regel – fx "mobilepay fra" ville ramme alle overførsler fra forskellige personer. */
const TOO_BROAD = /^(mobilepay|paypal|vipps|swipp|overforsel|overførsel|betaling|indbetaling|udbetaling)( (fra|til|from|to))?$|( (fra|til|from|to))$/;

export interface PendingTx { tx: Transaction; keyword: string; similar: number; suggestions: string[] }

export function uncategorizedQueue(txs: readonly Transaction[], c: Classifier, categories: readonly Category[]): PendingTx[] {
  const missing = txs.filter((t) => !t.manual && !c.effCat(t)).sort((a, b) => b.date.localeCompare(a.date) || Math.abs(b.amount) - Math.abs(a.amount));
  if (!missing.length) return [];
  const known = new Set(categories.map((x) => x.id));
  const byKey = new Map<string, Map<string, number>>(), used = { in: new Map<string, number>(), out: new Map<string, number>() };
  const bump = (m: Map<string, number>, id: string) => m.set(id, (m.get(id) ?? 0) + 1);
  for (const t of txs) {
    const id = c.effCat(t); if (!id || !known.has(String(id))) continue;
    bump(t.amount < 0 ? used.out : used.in, String(id));
    const k = groupKey(t); if (k) bump(byKey.get(k) ?? byKey.set(k, new Map()).get(k)!, String(id));
  }
  const top = (m: Map<string, number> | undefined) => [...(m ?? new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const missingByKey = new Map<string, number>();
  for (const t of missing) { const k = groupKey(t); if (k) missingByKey.set(k, (missingByKey.get(k) ?? 0) + 1); }
  // Ingen historik endnu: foreslå de første kategorier i pengenes retning
  const fallback = (out: boolean) => categories.filter((x) => (out ? x.kind === "expense" : x.kind === "income")).map((x) => x.id);
  return missing.map((tx) => {
    const k = groupKey(tx), keyword = TOO_BROAD.test(k) ? "" : k, out = tx.amount < 0;
    const suggestions = [...new Set([...top(byKey.get(k)), ...top(out ? used.out : used.in), ...fallback(out)])].slice(0, 3);
    return { tx, keyword, similar: keyword ? (missingByKey.get(keyword) ?? 1) : 1, suggestions };
  });
}
