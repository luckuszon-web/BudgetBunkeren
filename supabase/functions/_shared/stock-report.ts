// Ugentlig AI-rapport for ejede aktier (migration 027) – rene funktioner, delt med appens tests (stock-report.test.ts).
// Serveren bygger et kort, offentligt datagrundlag pr. aktie (kurs, udvikling, teknik, nyheder, regnskab), AI'en vurderer,
// om noget kritisk er under opsejling, og kun "kritisk" giver en push-besked.
import { technicalAnalysis } from "./indicators.ts";

export type ReportLevel = "ok" | "obs" | "kritisk";
export interface StockReport { date: string; level: ReportLevel; headline: string; text: string; points: string[] }
export interface ReportInput {
  symbol: string; navn: string; valuta: string; kurs: number | null; uge_pct: number | null; maaned_pct: number | null; fra_52u_top_pct: number | null;
  teknisk_score: number | null; trend: string | null; rsi: number | null; nyheder: { dato: string; titel: string; vurdering?: string }[]; regnskab?: string;
}

const pct = (a?: number, b?: number) => (a == null || b == null || !b ? null : Math.round((a / b - 1) * 1000) / 10);

/** Kompakt datagrundlag for én aktie (kun offentlige data). `c`/`d` = afsluttede dage. */
export function reportInput(symbol: string, name: string, currency: string, chart: { c: number[]; d: string[] } | null,
  news: { date: string; title: string; impact?: string }[], quarter?: string): ReportInput {
  const c = chart?.c ?? [], last = c[c.length - 1];
  const t = c.length > 30 && chart ? technicalAnalysis({ c, d: chart.d, price: last! }) : null;
  const top = c.length ? Math.max(...c.slice(-252)) : undefined;
  return {
    symbol, navn: name || symbol, valuta: currency, kurs: last ?? null,
    uge_pct: pct(last, c[c.length - 6]), maaned_pct: pct(last, c[c.length - 22]), fra_52u_top_pct: pct(last, top),
    teknisk_score: t?.score ?? null, trend: t?.trend ?? null, rsi: t?.values.rsi != null ? Math.round(t.values.rsi) : null,
    nyheder: news.slice(0, 8).map((n) => ({ dato: n.date, titel: n.title.slice(0, 160), ...(n.impact ? { vurdering: n.impact } : {}) })),
    ...(quarter ? { regnskab: quarter } : {}),
  };
}

export const REPORT_PROMPT = `Du skriver en kort ugentlig status på dansk til en privat investor om aktier, han EJER. ` +
  `Vurder for hver aktie, om noget KRITISK er under opsejling, som han bør være opmærksom på: profitvarsel/sænket guidance, ` +
  `markant kursfald (fx >15 % på en måned) med dårlig nyhed bag, retssag/regulering/undersøgelse, ledelsesflugt, kapitaludvidelse/udvanding, ` +
  `regnskabsproblemer, tab af stor kunde/patent, gældsproblemer. level: "kritisk" kun ved noget alvorligt og konkret; "obs" ved noget, ` +
  `der er værd at holde øje med; ellers "ok". Almindelige kurssvingninger er "ok". Brug kun de givne data – gæt ikke. ` +
  `headline ≤ 80 tegn, text 1–2 korte sætninger, points 0–3 korte punkter. Ingen købs-/salgsanbefaling. ` +
  `Svar KUN med JSON {"<symbol>": {"level": "ok|obs|kritisk", "headline": "...", "text": "...", "points": ["..."]}}.`;

const LEVELS: ReportLevel[] = ["ok", "obs", "kritisk"];
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Læs AI'ens svar. Ugyldige/manglende aktier udelades (gammel rapport bevares så). */
export function parseReports(text: string, symbols: readonly string[], date: string): Map<string, StockReport> {
  const out = new Map<string, StockReport>();
  let obj: Record<string, unknown> = {};
  try { const m = text.match(/\{[\s\S]*\}/); obj = m ? JSON.parse(m[0]) : {}; } catch { return out; }
  for (const s of symbols) {
    const r = obj[s] as Record<string, unknown> | undefined;
    if (!r || typeof r !== "object") continue;
    const level = LEVELS.includes(r.level as ReportLevel) ? r.level as ReportLevel : "ok", headline = clip(r.headline, 120);
    if (!headline) continue;
    const points = Array.isArray(r.points) ? r.points.map((p) => clip(p, 200)).filter(Boolean).slice(0, 3) : [];
    out.set(s, { date, level, headline, text: clip(r.text, 600), points });
  }
  return out;
}

/** Push-besked for de kritiske (én samlet besked pr. bruger). null = intet kritisk. */
export function reportMessage(items: { name: string; report: StockReport }[]): { title: string; body: string } | null {
  const crit = items.filter((x) => x.report.level === "kritisk");
  if (!crit.length) return null;
  return crit.length === 1
    ? { title: `${crit[0]!.name}: ${crit[0]!.report.headline}`, body: crit[0]!.report.text || "Se den ugentlige rapport i appen." }
    : { title: `${crit.length} af dine aktier kræver opmærksomhed`, body: crit.map((x) => `${x.name}: ${x.report.headline}`).join("\n") };
}
