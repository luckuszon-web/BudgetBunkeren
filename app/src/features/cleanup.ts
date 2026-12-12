/** Oprydning i posteringer: mulige dubletter og returvarer/tilbagebetalinger, der bør trækkes fra købet. */
import type { Transaction } from "@/types/finance";
import { addDays, groupKey, type Classifier } from "@/lib/finance-engine";

export interface Duplicate { id: string; ids: string[]; tx: Transaction }
export interface Refund { id: string; tx: Transaction; purchase: Transaction; categoryId: string }

/** Samme konto, dato, beløb og tekst. Første postering beholdes; resten foreslås talt ud. */
export function findDuplicates(txs: readonly Transaction[], skip: ReadonlySet<string>): Duplicate[] {
  const g = new Map<string, Transaction[]>();
  for (const t of txs) {
    if (t.manual) continue;
    const k = `${t.account_id ?? ""}|${t.date}|${t.amount}|${t.text}`;
    g.set(k, [...(g.get(k) ?? []), t]);
  }
  return [...g.values()].filter((l) => l.length > 1).map((l) => { const ids = l.map((t) => t.id).sort(); return { id: `dup:${ids.join(",")}`, ids, tx: l[0]! }; })
    .filter((d) => !skip.has(d.id) && !d.ids.slice(1).every((i) => skip.has(`ign:${i}`)));
}

/**
 * Indbetaling fra et sted, du har købt hos inden for 90 dage (fx returvare eller MobilePay tilbage), som ikke allerede
 * modregnes: uden kategori, eller med en automatisk indtægtskategori (ikke løn). Forslag: samme kategori som købet.
 */
export function findRefunds(txs: readonly Transaction[], c: Classifier, salaryCategoryId: string | null, skip: ReadonlySet<string>): Refund[] {
  const buys = new Map<string, Transaction[]>();
  for (const t of txs) if (t.amount < 0 && !t.manual && c.kindOf(t) === "expense" && c.effCat(t)) { const k = groupKey(t); if (k) buys.set(k, [...(buys.get(k) ?? []), t]); }
  const out: Refund[] = [];
  for (const t of txs) {
    if (t.amount <= 0 || t.manual || skip.has(`ref:${t.id}`)) continue;
    const cat = c.effCat(t), k = cat ? c.catById(cat)?.kind : null;
    if (cat && !(k === "income" && t.category_source !== "manual" && cat !== salaryCategoryId)) continue;
    const from = addDays(t.date, -90);
    const p = (buys.get(groupKey(t)) ?? []).filter((b) => b.date >= from && b.date <= t.date && -b.amount >= t.amount * 0.95)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (p) out.push({ id: `ref:${t.id}`, tx: t, purchase: p, categoryId: String(c.effCat(p)) });
  }
  return out.sort((a, b) => b.tx.date.localeCompare(a.tx.date));
}
