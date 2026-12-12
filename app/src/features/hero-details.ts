/** Detaljer bag "Til rådighed resten af måneden": hvad hvert af de fire tal består af. */
import type { FixedExpenseItem, IsoDate, Transaction, YearMonth } from "@/types/finance";
import { avg, daysInMonth, monthOf, totals, upcomingFixed, type Classifier } from "@/lib/finance-engine";
import { merchantName } from "@/lib/merchant-name";

export interface Part { id: string; name: string; v: number }
export interface HeroDetails {
  income: { received: number; avg: number; months: { m: YearMonth; v: number }[]; parts: Part[] };
  upcoming: { key: string; name: string; amount: number; date: IsoDate; late: boolean }[];
  spent: Part[];
  saved: Part[];
}
interface Ctx { classifier: Classifier; monthTxs: (m: YearMonth) => readonly Transaction[]; prevMonths: (m: YearMonth, n: number) => YearMonth[]; fixedExpenses: readonly FixedExpenseItem[] }

/** Summerer pr. kategori (fortegn vendt med `sign`), største først. */
function byCat(txs: readonly Transaction[], c: Classifier, keep: (t: Transaction) => boolean, sign: 1 | -1): Part[] {
  const m = new Map<string, number>();
  for (const t of txs) if (keep(t)) { const k = String(c.effCat(t) ?? "none"); m.set(k, (m.get(k) ?? 0) + sign * t.amount); }
  return [...m].filter(([, v]) => Math.abs(v) > 0.5).map(([id, v]) => ({ id, name: id === "none" ? "Uden kategori" : c.catById(id)?.name ?? "?", v })).sort((a, b) => b.v - a.v);
}

export function heroDetails(d: Ctx, today: IsoDate): HeroDetails {
  const c = d.classifier, m = monthOf(today), txs = d.monthTxs(m);
  const months = d.prevMonths(m, 3).map((q) => ({ m: q, v: totals(d.monthTxs(q), c).inc }));
  const upcoming = upcomingFixed(d.fixedExpenses, m, txs).map((f) => {
    const day = Math.min(f.day ?? +f.last_date.slice(8, 10), daysInMonth(m));
    const date = `${m}-${String(day).padStart(2, "0")}`;
    return { key: f.key, name: merchantName(f.name), amount: f.amount, date, late: date < today };
  }).sort((a, b) => a.date.localeCompare(b.date));
  return {
    income: { received: totals(txs, c).inc, avg: avg(months.map((x) => x.v)), months, parts: byCat(txs, c, c.isInc, 1) },
    upcoming,
    spent: byCat(txs, c, c.isExp, -1),
    saved: byCat(txs, c, (t) => c.kindOf(t) === "transfer", -1),
  };
}

export type PeriodKey = "inc" | "out" | "saved" | "oneoff";
/** "Periodens resultat" for en afsluttet periode: hvad hvert af de fire tal består af, pr. kategori. */
export function periodDetails(txs: readonly Transaction[], c: Classifier): Record<PeriodKey, Part[]> {
  return {
    inc: byCat(txs, c, c.isInc, 1),
    out: byCat(txs, c, c.isExp, -1),
    saved: byCat(txs, c, (t) => c.kindOf(t) === "transfer", -1),
    oneoff: byCat(txs, c, (t) => c.kindOf(t) === "oneoff", -1),
  };
}
