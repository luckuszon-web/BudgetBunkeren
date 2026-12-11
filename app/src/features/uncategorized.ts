/**
 * Posteringer, der stadig mangler kategori – én ad gangen med forslag (Posteringer øverst) – og forslag til
 * hurtigt valg af kategori (strøg på en postering).
 * Forslag: kategorier, du har givet lignende posteringer (samme ord), og ellers dine mest brugte i samme retning.
 */
import type { Category, Transaction } from "@/types/finance";
import { groupKey, type Classifier } from "@/lib/finance-engine";

/** For bredt ord til en regel – fx "mobilepay fra" ville ramme alle overførsler fra forskellige personer. */
const TOO_BROAD = /^(mobilepay|paypal|vipps|swipp|overforsel|overførsel|betaling|indbetaling|udbetaling)( (fra|til|from|to))?$|( (fra|til|from|to))$/;
/** Ordet til en regel for posteringen – tomt, hvis det er for bredt eller for kort. */
export const ruleKeyword = (t: Pick<Transaction, "text" | "counterparty">) => { const k = groupKey(t); return TOO_BROAD.test(k) || k.length < 3 ? "" : k; };

/** Bygger en forslagsfunktion ud fra alle posteringer (én gang) → op til `n` kategori-id'er for en postering. */
export function buildSuggester(txs: readonly Transaction[], c: Classifier, categories: readonly Category[]) {
  const known = new Set(categories.map((x) => x.id));
  const byKey = new Map<string, Map<string, number>>(), used = { in: new Map<string, number>(), out: new Map<string, number>() };
  const bump = (m: Map<string, number>, id: string) => m.set(id, (m.get(id) ?? 0) + 1);
  for (const t of txs) {
    const id = c.effCat(t); if (!id || !known.has(String(id))) continue;
    bump(t.amount < 0 ? used.out : used.in, String(id));
    const k = groupKey(t); if (k) bump(byKey.get(k) ?? byKey.set(k, new Map()).get(k)!, String(id));
  }
  const top = (m: Map<string, number> | undefined) => [...(m ?? new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  // Ingen historik endnu: foreslå kategorierne i pengenes retning
  const fallback = (out: boolean) => categories.filter((x) => (out ? x.kind === "expense" : x.kind === "income")).map((x) => x.id);
  return (tx: Transaction, n = 3): string[] => {
    const out = tx.amount < 0, cur = c.effCat(tx);
    return [...new Set([...top(byKey.get(groupKey(tx))), ...top(out ? used.out : used.in), ...fallback(out)])].filter((id) => id !== cur).slice(0, n);
  };
}

export interface PendingTx { tx: Transaction; keyword: string; similar: number; suggestions: string[] }

export function uncategorizedQueue(txs: readonly Transaction[], c: Classifier, categories: readonly Category[]): PendingTx[] {
  const missing = txs.filter((t) => !t.manual && !c.effCat(t)).sort((a, b) => b.date.localeCompare(a.date) || Math.abs(b.amount) - Math.abs(a.amount));
  if (!missing.length) return [];
  const suggest = buildSuggester(txs, c, categories);
  const missingByKey = new Map<string, number>();
  for (const t of missing) { const k = ruleKeyword(t); if (k) missingByKey.set(k, (missingByKey.get(k) ?? 0) + 1); }
  return missing.map((tx) => {
    const keyword = ruleKeyword(tx);
    return { tx, keyword, similar: keyword ? (missingByKey.get(keyword) ?? 1) : 1, suggestions: suggest(tx) };
  });
}
