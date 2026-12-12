/** Samfundsøkonomi: afledte nøgletal (realrente, pengemængde, multiplikator, realløn) og "kæden" fra centralbank til økonomien. Rene funktioner. */
import type { MacroData, MacroId, MacroPoint } from "@/services/macro-repository";

export type Unit = "pct" | "pp" | "idx" | "count" | "x" | "kr" | "mio" | "m2";
export interface Line { id: string; name: string; unit: Unit; points: MacroPoint[] }

const nf1 = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Offentlige tal (ikke dine beløb) – derfor almindelig talformatering. */
export function fmtUnit(v: number, unit: Unit, signed = false): string {
  const s = signed && v > 0 ? "+" : v < 0 ? "−" : "", a = Math.abs(v);
  if (unit === "pct") return `${s}${nf1.format(a)} %`;
  if (unit === "pp") return `${s}${nf1.format(a)} pp.`;
  if (unit === "x") return `${s}${nf2.format(a)}×`;
  if (unit === "kr") return `${s}${nf2.format(a)} kr.`;
  if (unit === "m2") return `${s}${nf0.format(a)} kr./m²`;
  if (unit === "mio") return `${s}${nf2.format(a / 1e6)} mio. kr.`;
  return `${s}${unit === "idx" ? nf1.format(a) : nf0.format(a)}`;
}

/** "2026M11" → "nov. 26", "2026K3" → "3. kv. 26". */
export function periodLabel(p: string): string {
  const y = p.slice(2, 4);
  if (p[4] === "K") return `${p[5]}. kv. ${y}`;
  return `${new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1, 1)).toLocaleDateString("da-DK", { month: "short", timeZone: "UTC" }).replace(".", "")}. ${y}`;
}
/** Flyt en periode n måneder/kvartaler. */
export function shiftPeriod(p: string, n: number): string {
  const y = +p.slice(0, 4);
  if (p[4] === "K") { const i = y * 4 + (+p[5]! - 1) + n; return `${Math.floor(i / 4)}K${(i % 4) + 1}`; }
  const i = y * 12 + (+p.slice(5, 7) - 1) + n;
  return `${Math.floor(i / 12)}M${String((i % 12) + 1).padStart(2, "0")}`;
}
const perYear = (p: string) => (p[4] === "K" ? 4 : 12);
const map = (pts: readonly MacroPoint[]) => new Map(pts.map((x) => [x.p, x.v]));

/** Vækst i pct. over 12 måneder / 4 kvartaler. */
export function yoy(pts: readonly MacroPoint[]): MacroPoint[] {
  const m = map(pts);
  return pts.flatMap((x) => { const b = m.get(shiftPeriod(x.p, -perYear(x.p))); return b ? [{ p: x.p, v: (x.v / b - 1) * 100 }] : []; });
}
/** Realrente efter Fisher: (1+i)/(1+π) − 1. Kvartalstal matches med inflationen i kvartalets sidste måned. */
export function realRate(rate: readonly MacroPoint[], infl: readonly MacroPoint[]): MacroPoint[] {
  const m = map(infl);
  return rate.flatMap((x) => {
    const pi = m.get(x.p[4] === "K" ? `${x.p.slice(0, 4)}M${String(+x.p[5]! * 3).padStart(2, "0")}` : x.p);
    return pi == null ? [] : [{ p: x.p, v: ((1 + x.v / 100) / (1 + pi / 100) - 1) * 100 }];
  });
}
/** Pengemultiplikator m ≈ M1 ÷ pengebasen (M1 i mio. kr., basen i mia. kr.). */
export function multiplier(m1: readonly MacroPoint[], base: readonly MacroPoint[]): MacroPoint[] {
  const b = map(base);
  return m1.flatMap((x) => { const h = b.get(x.p); return h ? [{ p: x.p, v: x.v / 1000 / h }] : []; });
}

/** a − b for perioder, hvor begge findes (fx rentespænd). */
export function diff(a: readonly MacroPoint[], b: readonly MacroPoint[]): MacroPoint[] {
  const m = map(b);
  return a.flatMap((x) => { const y = m.get(x.p); return y == null ? [] : [{ p: x.p, v: x.v - y }]; });
}
/** Dollarkurs i kr.: (kr. pr. 100 euro ÷ 100) ÷ dollar pr. euro. */
export function dkkPerUsd(eur: readonly MacroPoint[], usdEur: readonly MacroPoint[]): MacroPoint[] {
  const m = map(usdEur);
  return eur.flatMap((x) => { const u = m.get(x.p); return u ? [{ p: x.p, v: x.v / 100 / u }] : []; });
}

export const lastPoint = (pts?: readonly MacroPoint[]) => pts?.[pts.length - 1];
/** Ændring over ét år (i samme enhed – procentpoint for renter/procenter). */
export function yearChange(pts?: readonly MacroPoint[]): number | null {
  const l = lastPoint(pts); if (!l || !pts) return null;
  const b = map(pts).get(shiftPeriod(l.p, -perYear(l.p)));
  return b == null ? null : l.v - b;
}

/** Alle linjer, appen viser – rå og afledte. */
export function macroLines(d: MacroData): Record<string, Line> {
  const s = (id: MacroId) => d.series[id] ?? [];
  const L = (id: string, name: string, unit: Unit, points: MacroPoint[]): [string, Line] => [id, { id, name, unit, points }];
  return Object.fromEntries([
    L("policy", "Nationalbankens rente", "pct", s("policy")),
    L("cpi", "Inflation (forbrugerpriser)", "pct", s("cpi")),
    L("food", "Fødevarepriser", "pct", s("food")),
    L("realPolicy", "Realrente (Nationalbanken)", "pct", realRate(s("policy"), s("cpi"))),
    L("eur", "Kronekurs (kr. pr. euro)", "kr", s("eur").map((x) => ({ p: x.p, v: x.v / 100 }))),
    L("m1g", "Pengemængde M1, vækst", "pct", yoy(s("m1"))),
    L("m3g", "Pengemængde M3, vækst", "pct", yoy(s("m3"))),
    L("lendg", "Bankernes udlån, vækst", "pct", yoy(s("lending"))),
    L("mult", "Pengemultiplikator (M1 ÷ pengebase)", "x", multiplier(s("m1"), s("base"))),
    L("mortVar", "Realkredit, variabel rente", "pct", s("mortVar")),
    L("mortFix", "Realkredit, fast rente", "pct", s("mortFix")),
    L("realFix", "Realrente på fast realkreditlån", "pct", realRate(s("mortFix"), s("cpi"))),
    L("bankLend", "Bankernes udlånsrente (husholdninger)", "pct", s("bankLend")),
    L("bankDep", "Rente på indlån (husholdninger)", "pct", s("bankDep")),
    L("houseKbh", "Lejligheder i København, år/år", "pct", s("houseKbh")),
    L("houseDk", "Huse i hele landet, år/år", "pct", s("houseDk")),
    L("confidence", "Forbrugertillid", "idx", s("confidence")),
    L("unemp", "Ledighed", "pct", s("unemp")),
    L("gdp", "BNP-vækst pr. kvartal", "pct", s("gdp")),
    L("wage", "Lønstigning, år/år", "pct", s("wage")),
    L("realWage", "Reallønsvækst (løn − inflation)", "pct", realRate(s("wage"), s("cpi"))),
    L("forced", "Tvangsauktioner pr. måned", "count", s("forced")),
    L("ecbRate", "ECB's indlånsrente", "pct", s("ecbRate")),
    L("spread", "Nationalbanken minus ECB", "pp", diff(s("policy"), s("ecbRate"))),
    L("euCpi", "Inflation i euroområdet", "pct", s("euCpi")),
    L("de10y", "Tysk 10-årig statsrente", "pct", s("de10y")),
    L("usd", "Dollarkurs (kr. pr. dollar)", "kr", dkkPerUsd(s("eur"), s("usdEur"))),
    L("fedRate", "USA: Fed-renten", "pct", s("fedRate")),
    L("usCpi", "USA: inflation", "pct", s("usCpi")),
    L("us10y", "USA: 10-årig statsrente", "pct", s("us10y")),
    L("fedBalG", "Fed's balance, ændring på et år", "pct", yoy(s("fedBal"))),
    L("omxDkG", "Danske aktier, år/år", "pct", yoy(s("omxDk"))),
    L("sp500G", "USA: S&P 500, år/år", "pct", yoy(s("sp500"))),
    L("bankrupt", "Konkurser pr. måned", "count", s("bankrupt")),
  ]);
}

/** Nøgletallene øverst på siden. */
export const KEY_FIGURES = ["policy", "cpi", "realPolicy", "mortFix", "houseKbh", "unemp"] as const;
