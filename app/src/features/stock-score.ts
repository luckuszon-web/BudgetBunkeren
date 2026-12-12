/**
 * Samlet pointmodel (0-100) for en aktieanalyse – illustrativ vægtning, ingen garanti for afkast.
 * Teknisk 30 % (appens egen beregning), Regnskab 25 %, Nyheder 20 %, Marked 15 %, Værdiansættelse 10 % (AI ud fra de hentede data).
 * Områder uden data tæller ikke med (vægtene fordeles på resten). Konflikter fanger fx "stærk virksomhed, men dyr aktie".
 */
import type { AiStock } from "@/services/schemas-stocks";

export const WEIGHTS = [
  { key: "teknisk", label: "Teknisk analyse", w: 0.3 },
  { key: "regnskab", label: "Regnskab og økonomi", w: 0.25 },
  { key: "nyheder", label: "Nyheder og begivenheder", w: 0.2 },
  { key: "marked", label: "Marked og trends", w: 0.15 },
  { key: "vaerdi", label: "Værdiansættelse", w: 0.1 },
] as const;
export type AreaKey = (typeof WEIGHTS)[number]["key"];
export interface AreaScore { key: AreaKey; label: string; w: number; score: number | null; data: "god" | "begrænset" | "mangler"; text: string }

export function areaScores(technical: number, ai: AiStock): AreaScore[] {
  return WEIGHTS.map((x) => {
    if (x.key === "teknisk") return { ...x, score: technical, data: "god" as const, text: ai.technical };
    const a = ai.areas[x.key];
    return { ...x, score: a.data === "mangler" ? null : a.score, data: a.data, text: a.text };
  });
}
export function totalScore(areas: readonly AreaScore[]): number {
  const used = areas.filter((a) => a.score != null), w = used.reduce((s, a) => s + a.w, 0);
  return w ? Math.round(used.reduce((s, a) => s + a.score! * a.w, 0) / w) : 0;
}
export function scoreLabel(s: number): { label: string; tone: string } {
  if (s >= 85) return { label: "Meget attraktiv", tone: "text-success" };
  if (s >= 70) return { label: "Attraktiv", tone: "text-success" };
  if (s >= 55) return { label: "Neutral / afvent", tone: "text-foreground" };
  if (s >= 40) return { label: "Svag", tone: "text-warning" };
  return { label: "Meget svag", tone: "text-destructive" };
}

/** Situationer, hvor en høj eller lav score ikke må læses direkte som køb eller salg. */
export function conflicts(areas: readonly AreaScore[], rsi: number | null, recommendation: string): string[] {
  const s = Object.fromEntries(areas.map((a) => [a.key, a.score])) as Record<AreaKey, number | null>;
  const out: string[] = [], total = totalScore(areas);
  if (s.regnskab != null && s.vaerdi != null && s.regnskab >= 65 && s.vaerdi <= 40) out.push("Stærk virksomhed – men aktien virker dyr. Meget af det gode kan allerede være indregnet i kursen.");
  if (s.regnskab != null && s.teknisk! >= 65 && s.regnskab <= 40) out.push("Kursen ser teknisk stærk ud – men økonomien er svag. Stigningen hviler måske ikke på et solidt fundament.");
  if (s.regnskab != null && s.teknisk! <= 35 && s.regnskab >= 65) out.push("God økonomi, men kursen er i nedtur. Det kan blive interessant – men trenden har ikke vendt endnu.");
  if (s.vaerdi != null && s.regnskab != null && s.vaerdi >= 70 && s.regnskab <= 40) out.push("Billig – men måske med god grund (svag økonomi). Pas på \"value traps\".");
  if (rsi != null && rsi > 70 && total >= 70) out.push("Høj score, men aktien er overkøbt på kort sigt – et tilbagefald er ikke usandsynligt.");
  const buy = recommendation === "Køb" || recommendation === "Stærkt køb", sell = recommendation === "Sælg" || recommendation === "Reducér";
  if ((buy && total < 55) || (sell && total >= 70)) out.push("Anbefalingen afviger fra den samlede score – læs begrundelsen nøje.");
  return out;
}

/** Hvad har flyttet sig siden sidste vurdering? Samlet score, anbefaling og områder med mindst 5 points ændring (største først). */
export function scoreDiff(prev: { technical: number; ai: AiStock; date: string }, now: { technical: number; ai: AiStock }) {
  const a = areaScores(prev.technical, prev.ai), b = areaScores(now.technical, now.ai);
  const areas = b.flatMap((x, i) => { const p = a[i]!.score, n = x.score; return p != null && n != null && Math.abs(n - p) >= 5 ? [{ label: x.label, from: p, to: n }] : []; })
    .sort((x, y) => Math.abs(y.to - y.from) - Math.abs(x.to - x.from));
  return { date: prev.date, from: totalScore(a), to: totalScore(b), recFrom: prev.ai.recommendation, recTo: now.ai.recommendation, areas };
}
