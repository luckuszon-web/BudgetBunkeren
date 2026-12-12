/**
 * Pænere butiksnavne med AI: find de butikker (nøgle = `groupKey`), der ikke har et eget navn endnu,
 * og send kun deres bankteksters ordlyd – ingen beløb, datoer eller overførsler mellem personer.
 */
import type { Transaction } from "@/types/finance";
import { merchantName } from "@/lib/merchant-name";
import { nameKey } from "@/lib/display-name";

export interface NameItem { key: string; eksempler: string[]; nu: string; count: number }
/** Overførsler og MobilePay mellem personer kan indeholde navne på folk – dem sender vi ikke. */
const PERSONAL = /mobilepay|overf|^\s*(fra|til)\s|loen|løn|pension|skat/i;

export function nameCandidates(txs: readonly Transaction[], own: Record<string, string> = {}, max = 150): NameItem[] {
  const by = new Map<string, NameItem & { texts: Set<string> }>();
  for (const t of txs) {
    if (t.manual || t.amount >= 0) continue;
    const raw = (t.counterparty || t.text).trim(), key = nameKey(t);
    if (!key || own[key] || PERSONAL.test(raw)) continue;
    const it = by.get(key) ?? { key, eksempler: [], nu: merchantName(raw), count: 0, texts: new Set<string>() };
    it.count++; it.texts.add(raw);
    by.set(key, it);
  }
  return [...by.values()].sort((a, b) => b.count - a.count).slice(0, max)
    .map(({ texts, ...it }) => ({ ...it, eksempler: [...texts].slice(0, 3) }));
}

/** AI'ens forslag, der faktisk er en ændring. */
export function nameChanges(items: readonly NameItem[], names: Record<string, string>) {
  return items.flatMap((it) => {
    const n = names[it.key]?.trim();
    return n && n !== it.nu ? [{ key: it.key, from: it.nu, to: n, count: it.count }] : [];
  });
}
