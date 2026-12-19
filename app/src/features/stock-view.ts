/** Visning af aktier: formattering og listen "Hold øje med" (nyeste mønstre først). */
import type { StockChart } from "@/services/stocks-repository";
import { stockSignalsWithAge, stockStats, type StockSignal, type StockStats } from "./stock-signals";

export interface StockView { chart: StockChart; stats: StockStats; signals: StockSignal[]; fresh: number }

/** Offentlige kurser (ikke dine egne beløb) – vises altid, også når beløb er skjult. */
/** Kurs: hele tal over 1.000, 2 decimaler ellers – og 3 betydende cifre under 1 (fx billig kryptovaluta som 0,0000123). */
export const fmtPrice = (v: number, currency = "") =>
  `${v.toLocaleString("da-DK", v > 0 && v < 1 ? { maximumSignificantDigits: 3, minimumSignificantDigits: 2 } : { maximumFractionDigits: v >= 1000 ? 0 : 2, minimumFractionDigits: v >= 1000 ? 0 : 2 })}${currency ? ` ${currency}` : ""}`;
export const fmtPct = (v: number | null) => (v == null ? "–" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v * 100).toLocaleString("da-DK", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`);
export const toneOf = (v: number | null) => (v == null || Math.abs(v) < 0.0005 ? "" : v > 0 ? "text-success" : "text-destructive");
/** Kort navn uden "A/S", "Inc." osv. */
export const shortName = (c: Pick<StockChart, "name" | "symbol">) => (c.name || c.symbol).replace(/\s+(A\/S|AS|Inc\.?|Corporation|SE|N|Abp|Holdings?|Company \(The\)|ser\. B|B)$/i, "").replace(/\s{2,}/g, " ").trim();

export function viewOf(chart: StockChart): StockView {
  const signals = stockSignalsWithAge(chart);
  return { chart, stats: stockStats(chart), signals, fresh: signals.length ? Math.min(...signals.map((s) => s.age ?? 60)) : 99 };
}

/** "Hold øje med": aktier med mindst ét mønster – de nyeste først, så de stærkeste. */
export function watchList(views: readonly StockView[]): StockView[] {
  return views.filter((v) => v.signals.length).sort((a, b) => a.fresh - b.fresh || b.signals[0]!.strength - a.signals[0]!.strength);
}

const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
/** Akse-mærker: hvert kvartal (eller hver måned ved korte perioder), årstal ved januar. */
export const monthTicks = (dates: readonly string[], every = 3) => dates.flatMap((d, i) => (i > 0 && d.slice(5, 7) !== dates[i - 1]!.slice(5, 7) && (+d.slice(5, 7) - 1) % every === 0
  ? [{ i, label: d.slice(5, 7) === "01" ? d.slice(0, 4) : MONTHS[+d.slice(5, 7) - 1]! }] : []));
