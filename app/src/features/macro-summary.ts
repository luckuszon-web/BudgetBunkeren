/**
 * "Sådan går det": en samlet vurdering af økonomien ud fra faste regler (ingen AI).
 * Hvert område får grøn/gul/rød ud fra pejlemærker (fx inflationsmålet på 2\u00a0%), og overskriften afgøres af, hvor mange der er gode og dårlige.
 */
import { fmtUnit, lastPoint, yearChange, type Line } from "./macro";

export type Tone = "good" | "mixed" | "bad";
export interface SummaryPoint { id: string; label: string; tone: Tone; text: string }
export interface MacroSummary { tone: Tone; headline: string; text: string; points: SummaryPoint[] }

type L = Record<string, Line>;
const v = (l: L, id: string) => lastPoint(l[id]?.points)?.v;
const c = (l: L, id: string) => yearChange(l[id]?.points);
const f = (l: L, id: string, signed = false) => fmtUnit(v(l, id)!, l[id]!.unit, signed);

/** Hvert område: returnerer null, hvis tallene mangler. */
const RULES: ((l: L) => SummaryPoint | null)[] = [
  (l) => {
    const pi = v(l, "cpi"); if (pi == null) return null;
    const d = c(l, "cpi"), dir = d == null || Math.abs(d) < 0.3 ? "" : d > 0 ? ", og den er stigende" : ", og den er faldende";
    const tone: Tone = pi >= 0.5 && pi <= 2.5 ? "good" : pi <= 4 ? "mixed" : "bad";
    return { id: "prices", label: "Priser", tone, text: `Inflationen er ${f(l, "cpi")}${dir}. ${tone === "good" ? "Tæt på målet på 2\u00a0%." : pi < 0.5 ? "Priserne står næsten stille." : "Over målet på 2\u00a0% – pengene rækker kortere."}` };
  },
  (l) => {
    const r = v(l, "policy"), real = v(l, "realPolicy"); if (r == null) return null;
    const d = c(l, "policy");
    const move = d == null || Math.abs(d) < 0.1 ? "uændret" : d > 0 ? "steget" : "faldet";
    const tone: Tone = d != null && d > 0.4 ? "mixed" : "good";
    return { id: "rates", label: "Renter", tone, text: `Renten er ${move} til ${f(l, "policy")} det seneste år${real == null ? "." : real > 0 ? " – opsparing vokser reelt, men lån er dyrere." : " – lån er reelt billige, men opsparing mister værdi."}` };
  },
  (l) => {
    const u = v(l, "unemp"); if (u == null) return null;
    const d = c(l, "unemp");
    const tone: Tone = d != null && d > 0.4 ? "bad" : u > 5 ? "mixed" : "good";
    return { id: "jobs", label: "Job", tone, text: `Ledigheden er ${f(l, "unemp")}${d != null && d > 0.4 ? " og stigende – arbejdsmarkedet bliver svagere." : u <= 5 ? " – det er lavt, og der er god brug for arbejdskraft." : "."}` };
  },
  (l) => {
    const g = v(l, "gdp"), conf = v(l, "confidence"); if (g == null && conf == null) return null;
    const tone: Tone = g != null && g < 0 ? "bad" : conf != null && conf < -10 ? "mixed" : "good";
    const parts = [g != null ? `BNP voksede ${f(l, "gdp")} i seneste kvartal` : "", conf != null ? `forbrugertilliden er ${f(l, "confidence")}${conf < -10 ? " – danskerne er forsigtige" : conf >= 0 ? " – danskerne er optimistiske" : ""}` : ""].filter(Boolean);
    return { id: "growth", label: "Vækst", tone, text: `${parts.join(", og ")}.`.replace(/^./, (x) => x.toUpperCase()) };
  },
  (l) => {
    const rw = v(l, "realWage"); if (rw == null) return null;
    const tone: Tone = rw >= 0.5 ? "good" : rw >= -0.5 ? "mixed" : "bad";
    return { id: "wallet", label: "Din pengepung", tone, text: `Lønnen stiger ${f(l, "wage")} om året – ${rw >= 0 ? `${fmtUnit(rw, "pct")} mere end priserne, så købekraften vokser.` : `${fmtUnit(-rw, "pct")} mindre end priserne, så købekraften falder.`}` };
  },
  (l) => {
    const h = v(l, "houseKbh") ?? v(l, "houseDk"); if (h == null) return null;
    const id = v(l, "houseKbh") != null ? "houseKbh" : "houseDk";
    const tone: Tone = h < -3 ? "bad" : h > 10 || h < 0 ? "mixed" : "good";
    return { id: "housing", label: "Bolig", tone, text: `${id === "houseKbh" ? "Lejligheder i København" : "Huse"} er steget ${f(l, id)} på et år${h > 10 ? " – et meget varmt marked." : h < 0 ? " – priserne falder." : "."}` };
  },
  (l) => {
    const dk = v(l, "omxDkG"), us = v(l, "sp500G"); if (dk == null && us == null) return null;
    const avg = ((dk ?? us)! + (us ?? dk)!) / 2;
    const tone: Tone = avg < -10 ? "bad" : avg < 0 ? "mixed" : "good";
    const parts = [dk != null ? `danske aktier ${f(l, "omxDkG", true)}` : "", us != null ? `amerikanske ${f(l, "sp500G", true)}` : ""].filter(Boolean);
    return { id: "markets", label: "Aktier", tone, text: `På et år: ${parts.join(", ")}.` };
  },
  (l) => {
    const b = c(l, "bankrupt"), fa = c(l, "forced"); if (b == null && fa == null) return null;
    const up = (x: number | null, l0: string) => (x == null ? null : v(l, l0) ? x / Math.max(1, v(l, l0)! - x) : null);
    const rb = up(b, "bankrupt"), rf = up(fa, "forced");
    const worst = Math.max(rb ?? -1, rf ?? -1);
    const tone: Tone = worst > 0.25 ? "bad" : worst > 0.1 ? "mixed" : "good";
    return { id: "stress", label: "Stresstegn", tone, text: tone === "good" ? "Konkurser og tvangsauktioner stiger ikke mærkbart." : `${rb != null && rb > 0.1 ? "Flere konkurser" : "Flere tvangsauktioner"} end for et år siden – nogle mærker de høje priser og renter.` };
  },
];

const HEAD: Record<Tone, string> = { good: "Økonomien står stærkt", mixed: "Et blandet billede", bad: "Økonomien er under pres" };
const join = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} og ${xs[xs.length - 1]}`);

export function macroSummary(l: L): MacroSummary | null {
  const points = RULES.map((r) => r(l)).filter((p): p is SummaryPoint => !!p);
  if (points.length < 3) return null;
  const good = points.filter((p) => p.tone === "good"), bad = points.filter((p) => p.tone === "bad"), mixed = points.filter((p) => p.tone === "mixed");
  const tone: Tone = bad.length >= 2 || bad.length > good.length ? "bad" : good.length >= points.length * 0.6 && bad.length === 0 ? "good" : "mixed";
  const lc = (p: SummaryPoint) => p.label.toLowerCase();
  const plus = good.length ? `Godt nyt fra ${join(good.map(lc))}` : "";
  const minus = [...bad, ...mixed].length ? `hold øje med ${join([...bad, ...mixed].map(lc))}` : "";
  const text = plus && minus ? `${plus} – men ${minus}.` : `${(plus || minus).replace(/^./, (x) => x.toUpperCase())}.`;
  return { tone, headline: HEAD[tone], text, points };
}
