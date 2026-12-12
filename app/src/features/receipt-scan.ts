/**
 * Kvitteringsscanning: hvad AI læste (varelinjer med gruppe og kategori), match mod bankposteringen,
 * fordeling på kategorier (til "Del op") og overblikket "Hvad går pengene til".
 */
import type { ReceiptItem, ReceiptRead, ReceiptScan } from "@/services/schemas-receipts";
import type { Transaction } from "@/types/finance";

export { RECEIPT_GROUPS, ReceiptReadSchema, ReceiptItemSchema } from "@/services/schemas-receipts";
export type { ReceiptItem, ReceiptRead, ReceiptScan } from "@/services/schemas-receipts";

const round2 = (n: number) => Math.round(n * 100) / 100;
const dayDiff = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
/** Kvitteringens beløb: totalen, eller summen af linjerne hvis totalen mangler. */
export const receiptTotal = (r: ReceiptRead) => round2(r.total > 0 ? r.total : r.items.reduce((s, i) => s + i.amount, 0));

/** Find bankposteringen: en udgift med samme beløb (±1 kr.) højst 4 dage efter købet (eller nyeste, hvis datoen mangler). */
export function matchTransaction(r: ReceiptRead, txs: readonly Transaction[], taken: ReadonlySet<string> = new Set()): Transaction | null {
  const total = receiptTotal(r);
  if (total <= 0) return null;
  const hits = txs.filter((t) => t.amount < 0 && !t.splitOf && !taken.has(t.id) && Math.abs(-t.amount - total) <= 1
    && (!r.date || (Date.parse(t.date) >= Date.parse(r.date) - 864e5 && dayDiff(t.date, r.date) <= 4)));
  const exact = hits.filter((t) => Math.abs(-t.amount - total) < 0.01);
  const pool = exact.length ? exact : hits;
  return [...pool].sort((a, b) => (r.date ? dayDiff(a.date, r.date) - dayDiff(b.date, r.date) : b.date.localeCompare(a.date)))[0] ?? null;
}

/**
 * Fordeling på kategorier: summen pr. kategori, skaleret så delene giver præcis posteringens beløb (rabatter/øreafrunding).
 * Varer uden kategori lægges til den største. Returnerer tom liste, hvis intet har kategori.
 */
export function categoryParts(items: readonly ReceiptItem[], txAmount: number): { category_id: string; amount: number }[] {
  const by = new Map<string, number>(); let none = 0;
  for (const i of items) { if (i.category_id) by.set(i.category_id, (by.get(i.category_id) ?? 0) + i.amount); else none += i.amount; }
  const parts = [...by].filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]);
  if (!parts.length) return [];
  parts[0]![1] += none;
  const sum = parts.reduce((s, [, a]) => s + a, 0), target = Math.abs(txAmount), sign = txAmount < 0 ? -1 : 1;
  const out = parts.map(([category_id, a]) => ({ category_id, amount: round2((a / sum) * target) }));
  out[0]!.amount = round2(target - out.slice(1).reduce((s, p) => s + p.amount, 0));
  return out.map((p) => ({ ...p, amount: sign * p.amount }));
}

export interface GroupTotal { group: string; amount: number; share: number; items: { name: string; amount: number; count: number }[] }
/** "Hvad går pengene til": beløb pr. varegruppe for kvitteringer i perioden [from, to] (Rabat/Pant trækkes fra/lægges til grupperne som de er). */
export function groupTotals(scans: readonly ReceiptScan[], from: string, to: string): { total: number; count: number; groups: GroupTotal[] } {
  const inRange = scans.filter((s) => { const d = s.date || s.created.slice(0, 10); return d >= from && d <= to; });
  const map = new Map<string, Map<string, { amount: number; count: number }>>();
  for (const s of inRange) for (const i of s.items) {
    const g = map.get(i.group) ?? new Map(); map.set(i.group, g);
    const k = i.name || "Ukendt vare", cur = g.get(k) ?? { amount: 0, count: 0 };
    g.set(k, { amount: cur.amount + i.amount, count: cur.count + 1 });
  }
  const groups = [...map].map(([group, m]) => ({
    group, amount: round2([...m.values()].reduce((s, v) => s + v.amount, 0)),
    items: [...m].map(([name, v]) => ({ name, amount: round2(v.amount), count: v.count })).sort((a, b) => b.amount - a.amount),
  })).filter((g) => Math.abs(g.amount) >= 0.01);
  const total = round2(groups.reduce((s, g) => s + Math.max(0, g.amount), 0));
  return { total, count: inRange.length, groups: groups.map((g) => ({ ...g, share: total > 0 ? Math.max(0, g.amount) / total : 0 })).sort((a, b) => b.amount - a.amount) };
}
