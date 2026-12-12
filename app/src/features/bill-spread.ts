/**
 * Regninger, der betales kvartalsvis, halvårligt eller årligt, fordeles over månederne OVERALT (budget, overblik,
 * disponibelt, nøgletal, grafer): en årlig regning på 1.200 kr. tæller 100 kr. i betalingsmåneden og de 11 følgende.
 * Kun listen under Posteringer viser den rigtige betaling. Se `spreadTransactions`.
 */
import type { BillCadence, Transaction, YearMonth } from "@/types/finance";
import { monthOf, monthsBetween, recurringKey, round2, shiftMonth, type Classifier } from "@/lib/finance-engine";
import { merchantName } from "@/lib/merchant-name";

export const CADENCE_MONTHS: Record<BillCadence, number> = { quarterly: 3, halfyear: 6, annual: 12 };
export const CADENCE_LABEL: Record<BillCadence, string> = { quarterly: "kvartal", halfyear: "halve år", annual: "år" };

export interface SpreadBill {
  key: string; name: string; cadence: BillCadence; categoryId: string | null;
  /** Seneste betaling (positiv) og dens måned. */
  lastAmount: number; lastMonth: YearMonth | null;
  /** Det, der tæller i budgettet pr. måned. */
  monthly: number;
}
export interface BillSpread {
  /** Er posteringen en markeret regning (den tæller så ikke med sit fulde beløb i budgettet)? */
  isSpread(t: Transaction): boolean;
  /** Fordelt beløb for en kategori i en måned. */
  share(categoryId: string, m: YearMonth): number;
  bills: SpreadBill[];
}

export function spreadBills(txs: readonly Transaction[], c: Classifier, cadences: Readonly<Record<string, BillCadence>>): BillSpread {
  const keys = new Set(Object.keys(cadences)), lookup = cadenceLookup(cadences);
  const keyOf = (t: Transaction): string | null => { const rk = recurringKey(t); if (keys.has(rk)) return rk; if (!lookup(t)) return null;
    return Object.keys(cadences).find((k) => { const n = recurringKey({ text: k, counterparty: null }); return rk === n || rk.startsWith(`${n} `) || n.startsWith(`${rk} `); }) ?? null; };
  // Betalinger pr. regning og måned (netto, positiv = udgift); kategorien er den seneste betalings
  const by = new Map<string, { name: string; cat: string | null; months: Map<YearMonth, number>; last: string }>();
  for (const t of txs) {
    if (!keys.size || !c.isExp(t)) continue;
    const k = keyOf(t); if (!k) continue;
    const g = by.get(k) ?? { name: t.counterparty || t.text, cat: null, months: new Map(), last: "" };
    const m = monthOf(t.date);
    g.months.set(m, (g.months.get(m) ?? 0) - t.amount);
    if (t.date >= g.last) { g.last = t.date; g.cat = c.effCat(t); g.name = t.counterparty || t.text; }
    by.set(k, g);
  }
  /** Seneste betaling på eller før m – kun hvis den stadig "dækker" m (inden for 2 perioder, så en sen betaling ikke giver et hul). */
  const coverFor = (k: string, m: YearMonth) => {
    const g = by.get(k); if (!g) return null;
    const n = CADENCE_MONTHS[cadences[k]!];
    let best: YearMonth | null = null;
    for (const pm of g.months.keys()) if (pm <= m && (!best || pm > best)) best = pm;
    return best && monthsBetween(best, m) < 2 * n && g.months.get(best)! > 0 ? g.months.get(best)! / n : 0;
  };
  const bills: SpreadBill[] = [...keys].map((k) => {
    const g = by.get(k), n = CADENCE_MONTHS[cadences[k]!];
    const lastMonth = g ? [...g.months.keys()].sort().pop() ?? null : null, lastAmount = lastMonth ? g!.months.get(lastMonth)! : 0;
    return { key: k, name: merchantName(g?.name ?? k), cadence: cadences[k]!, categoryId: g?.cat ?? null, lastAmount, lastMonth, monthly: lastAmount / n };
  }).sort((a, b) => b.monthly - a.monthly);

  return {
    isSpread: (t) => keys.size > 0 && c.isExp(t) && !!keyOf(t),
    share: (cat, m) => { let s = 0; for (const [k, g] of by) if (g.cat === cat) s += coverFor(k, m) ?? 0; return s; },
    bills,
  };
}

/**
 * Finder den gemte nøgle for en postering. Ældre nøgler kan indeholde et månedsnavn ("forsikring januar") fra før
 * recurringKey fjernede dem – de matches stadig, hvis de (renset) er starten af posteringens nøgle.
 */
export function cadenceLookup(cadences: Readonly<Record<string, BillCadence>>): (t: Transaction) => BillCadence | null {
  const stored = Object.keys(cadences).map((k) => ({ k, n: recurringKey({ text: k, counterparty: null }) })).filter((x) => x.n);
  return (t) => {
    if (!stored.length) return null;
    const rk = recurringKey(t);
    if (cadences[rk]) return cadences[rk]!;
    const hit = stored.find((x) => rk === x.n || rk.startsWith(`${x.n} `) || x.n.startsWith(`${rk} `));
    return hit ? cadences[hit.k]! : null;
  };
}

/**
 * Erstatter hver betaling af en markeret regning med n lige store dele: betalingsmåneden og de følgende (n = 3/6/12),
 * dog højst frem til `until` (denne måned). Første del beholder datoen, resten ligger den 1. i måneden.
 */
export function spreadTransactions(txs: readonly Transaction[], c: Classifier, cadences: Readonly<Record<string, BillCadence>>, until: YearMonth): Transaction[] {
  const lookup = cadenceLookup(cadences);
  if (!Object.keys(cadences).length) return txs as Transaction[];
  const out: Transaction[] = [];
  for (const t of txs) {
    const cad = c.isExp(t) && !t.manual ? lookup(t) : null;
    if (!cad) { out.push(t); continue; }
    const n = CADENCE_MONTHS[cad], part = round2(t.amount / n), m0 = monthOf(t.date);
    for (let i = 0; i < n; i++) {
      const m = shiftMonth(m0, i);
      if (m > until) break;
      const amount = i === n - 1 ? round2(t.amount - part * (n - 1)) : part;
      out.push({ ...t, id: `${t.id}~${i}`, spreadOf: t.splitOf ?? t.id, spreadPart: `${i + 1}/${n}`, amount,
        date: i === 0 ? t.date : `${m}-01` });
    }
  }
  return out;
}
