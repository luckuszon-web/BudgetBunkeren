/**
 * "Hold øje med": faste, gennemsigtige kursmønstre ud fra lukkekurser (ingen anbefalinger – kun "her sker noget").
 * Rene funktioner; testes i stock-signals.test.ts.
 */
import type { StockChart } from "@/services/stocks-repository";

export type SignalId = "drop" | "low" | "turnUp" | "oversold" | "high" | "turnDown";
export interface StockSignal { id: SignalId; title: string; text: string; tone: "watch" | "caution"; strength: number; /** Handelsdage signalet har været der (0 = ny i dag, højst 60). */ age?: number }
export interface StockStats {
  price: number; change1d: number | null; change1m: number | null; change1y: number | null;
  high52: number; low52: number; fromHigh: number; ma50: number | null; ma200: number | null; rsi14: number | null;
}

const pct = (a: number, b: number) => (b ? a / b - 1 : 0);
const prefixCache = new WeakMap<readonly number[], number[]>();
const prefix = (c: readonly number[]) => { let p = prefixCache.get(c); if (!p) { p = [0]; for (const v of c) p.push(p[p.length - 1]! + v); prefixCache.set(c, p); } return p; };
/** Glidende gennemsnit af n dage, der slutter på dag i (O(1) via løbende sum). */
const maAt = (c: readonly number[], i: number, n: number) => { if (i + 1 < n) return null; const p = prefix(c); return (p[i + 1]! - p[i + 1 - n]!) / n; };
/** Kursen n handelsdage tilbage (eller null). */
const back = (c: readonly number[], n: number) => (c.length > n ? c[c.length - 1 - n]! : null);

/** RSI (14 dage, Wilders udglatning): under 30 = faldet usædvanlig hurtigt, over 70 = steget hurtigt. */
export function rsi(c: readonly number[], n = 14): number | null {
  if (c.length <= n) return null;
  let up = 0, down = 0;
  for (let i = 1; i <= n; i++) { const d = c[i]! - c[i - 1]!; if (d > 0) up += d; else down -= d; }
  up /= n; down /= n;
  for (let i = n + 1; i < c.length; i++) { const d = c[i]! - c[i - 1]!; up = (up * (n - 1) + Math.max(d, 0)) / n; down = (down * (n - 1) + Math.max(-d, 0)) / n; }
  return down === 0 ? 100 : 100 - 100 / (1 + up / down);
}

export function stockStats(s: Pick<StockChart, "c" | "price">): StockStats {
  const c = s.c, last = c.length - 1, year = c.slice(-252), price = s.price || c[last]!;
  const high52 = Math.max(...year, price), low52 = Math.min(...year, price);
  const ch = (n: number) => { const b = back(c, n); return b == null ? null : pct(price, b); };
  return { price, change1d: ch(1), change1m: ch(21), change1y: ch(251), high52, low52, fromHigh: pct(price, high52), ma50: maAt(c, last, 50), ma200: maAt(c, last, 200), rsi14: rsi(c) };
}

/** Antal handelsdage i træk (bagud fra dag `end`), hvor kursen lå på samme side af 200-dages snittet som `below`. */
function streak(c: readonly number[], end: number, below: boolean): number {
  let n = 0;
  for (let i = end; i >= 199; i--) { const m = maAt(c, i, 200)!; if ((c[i]! < m) !== below) break; n++; }
  return n;
}
/** Krydsede kursen 200-dages snittet inden for de seneste `within` dage efter mindst `before` dage på den anden side? */
function crossed(c: readonly number[], up: boolean, within = 10, before = 60): boolean {
  const last = c.length - 1;
  for (let k = 0; k < within; k++) {
    const i = last - k; if (i < 200) return false;
    const now = maAt(c, i, 200)!, prev = maAt(c, i - 1, 200)!;
    const isCross = up ? c[i]! > now && c[i - 1]! <= prev : c[i]! < now && c[i - 1]! >= prev;
    if (isCross) return streak(c, i - 1, up) >= before && (up ? c[last]! > maAt(c, last, 200)! : c[last]! < maAt(c, last, 200)!);
  }
  return false;
}

const pctTxt = (v: number) => `${Math.round(Math.abs(v) * 100)} %`;

/** De mønstre, aktien viser lige nu – stærkeste først. */
export function stockSignals(s: Pick<StockChart, "c" | "price">): StockSignal[] {
  const c = s.c, st = stockStats(s), out: StockSignal[] = [];
  if (c.length < 60) return out;
  const recentHigh = c.length >= 252 && Math.max(...c.slice(-5)) >= Math.max(...c.slice(-252, -5));
  if (st.fromHigh <= -0.25) out.push({ id: "drop", tone: "watch", strength: Math.min(1, -st.fromHigh), title: `${pctTxt(st.fromHigh)} under årets top`,
    text: "Kursen er faldet meget fra toppen det seneste år. Det kan være et godt selskab til lavere pris – eller et tegn på reelle problemer. Undersøg hvorfor, før du gør noget." });
  if (st.price <= st.low52 * 1.03) out.push({ id: "low", tone: "watch", strength: 0.7, title: "Tæt på årets laveste kurs",
    text: "Kursen ligger ved bunden af det seneste år. Hold øje med, om faldet stopper – eller om det fortsætter." });
  if (st.rsi14 != null && st.rsi14 < 30) out.push({ id: "oversold", tone: "watch", strength: 0.6 + (30 - st.rsi14) / 60, title: `Faldet hurtigt (RSI ${Math.round(st.rsi14)})`,
    text: "Kursen er faldet usædvanlig hurtigt de seneste uger (RSI under 30). Efter så hurtige fald kommer der ofte en pause eller et lille hop op – men ikke altid." });
  if (c.length >= 262 && crossed(c, true)) out.push({ id: "turnUp", tone: "watch", strength: 0.8, title: "Vender op over 200-dages snittet",
    text: "Efter mindst 3 måneder under sit 200-dages gennemsnit er kursen nu igen over det. Mange ser det som et tegn på, at en nedtur kan være ved at vende." });
  if (c.length >= 262 && crossed(c, false)) out.push({ id: "turnDown", tone: "caution", strength: 0.6, title: "Falder under 200-dages snittet",
    text: "Efter mindst 3 måneder over sit 200-dages gennemsnit er kursen nu under det. Det kan være starten på en svagere periode." });
  if (recentHigh) out.push({ id: "high", tone: "watch", strength: 0.5, title: "Ny top for året",
    text: "Kursen har lige sat ny top for det seneste år. Stærke aktier fortsætter tit et stykke tid – men de er også dyrere end før." });
  return out.sort((a, b) => b.strength - a.strength);
}

/** Forklaringer til ordbogen nederst på siden. */
export const STOCK_TERMS: [string, string][] = [
  ["200-dages snit", "Gennemsnittet af de seneste 200 handelsdages lukkekurser (ca. 10 måneder). Viser den lange tendens: over = op, under = ned."],
  ["RSI", "Relative Strength Index (0–100). Måler hvor hurtigt kursen har bevæget sig de seneste 14 dage. Under 30 = faldet hurtigt, over 70 = steget hurtigt."],
  ["Årets top/bund", "Højeste og laveste kurs de seneste 52 uger."],
  ["Kursfald fra top", "Hvor langt kursen ligger under årets højeste. Store fald kan være en mulighed – eller et faresignal."],
];

/** Signaler med alder: hvor mange handelsdage hvert signal har været der – så nye mønstre kan vises først. */
export function stockSignalsWithAge(s: Pick<StockChart, "c" | "price">, maxAge = 60): StockSignal[] {
  const now = stockSignals(s);
  return now.map((sig) => {
    let age = 0;
    for (let k = 1; k <= maxAge && s.c.length - k >= 60; k++) {
      const c = s.c.slice(0, s.c.length - k);
      if (!stockSignals({ c, price: c[c.length - 1]! }).some((x) => x.id === sig.id)) break;
      age = k;
    }
    return { ...sig, age };
  });
}
/** "i dag", "for 3 dage siden", "i over 2 måneder". */
export const ageText = (age: number | undefined) => age == null ? "" : age === 0 ? "ny i dag" : age >= 60 ? "i over 2 måneder" : age < 5 ? `for ${age} ${age === 1 ? "handelsdag" : "handelsdage"} siden` : `i ${age} handelsdage`;
