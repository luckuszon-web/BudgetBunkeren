/**
 * Teknisk analyse af én aktie ud fra lukkekurser: SMA 50/200, EMA 20, RSI 14, MACD (12/26/9) og Bollinger Bands (20, 2).
 * Gennemsigtig pointmodel (0-100): SMA 30, MACD 20, Bollinger 20, EMA 15, RSI 15.
 * FÆLLES for appen (features/stock-technical.ts re-eksporterer) og serverens alarmmotor (stock-alerts.ts) – så de regner ens.
 * Rene funktioner uden afhængigheder; testes i app/src/features/stock-technical.test.ts.
 */
/** Kurs med danske decimaler (samme som appens fmtPrice). */
const fmtPrice = (v: number) => v.toLocaleString("da-DK", { maximumFractionDigits: v >= 1000 ? 0 : 2, minimumFractionDigits: v >= 1000 ? 0 : 2 });

type Series = (number | null)[];

export function smaSeries(c: readonly number[], n: number): Series {
  const out: Series = []; let sum = 0;
  c.forEach((v, i) => { sum += v; if (i >= n) sum -= c[i - n]!; out.push(i >= n - 1 ? sum / n : null); });
  return out;
}
/** Eksponentielt gennemsnit; startes med det simple gennemsnit af de første n dage. Null-værdier i starten springes over. */
export function emaSeries(c: readonly (number | null)[], n: number): Series {
  const out: Series = [], k = 2 / (n + 1); let prev: number | null = null, seed: number[] = [];
  for (const v of c) {
    if (v == null) { out.push(null); continue; }
    if (prev == null) { seed.push(v); if (seed.length === n) { prev = seed.reduce((a, b) => a + b, 0) / n; seed = []; } out.push(prev); continue; }
    prev = v * k + prev * (1 - k); out.push(prev);
  }
  return out;
}
export function rsiSeries(c: readonly number[], n = 14): Series {
  const out: Series = c.map(() => null);
  if (c.length <= n) return out;
  let up = 0, down = 0;
  for (let i = 1; i <= n; i++) { const d = c[i]! - c[i - 1]!; if (d > 0) up += d; else down -= d; }
  up /= n; down /= n;
  const val = () => (down === 0 ? 100 : 100 - 100 / (1 + up / down));
  out[n] = val();
  for (let i = n + 1; i < c.length; i++) { const d = c[i]! - c[i - 1]!; up = (up * (n - 1) + Math.max(d, 0)) / n; down = (down * (n - 1) + Math.max(-d, 0)) / n; out[i] = val(); }
  return out;
}
export function macdSeries(c: readonly number[]) {
  const e12 = emaSeries(c, 12), e26 = emaSeries(c, 26);
  const macd: Series = c.map((_, i) => (e12[i] == null || e26[i] == null ? null : e12[i]! - e26[i]!));
  const signal = emaSeries(macd, 9);
  return { macd, signal, hist: macd.map((m, i) => (m == null || signal[i] == null ? null : m - signal[i]!)) };
}
export function bollingerSeries(c: readonly number[], n = 20, k = 2) {
  const mid = smaSeries(c, n), upper: Series = [], lower: Series = [];
  c.forEach((_, i) => {
    const m = mid[i];
    if (m == null) { upper.push(null); lower.push(null); return; }
    let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j]! - m) ** 2;
    const sd = Math.sqrt(s / n); upper.push(m + k * sd); lower.push(m - k * sd);
  });
  return { mid, upper, lower };
}

export type Tone = "pos" | "neg" | "neutral";
export interface TechItem { id: "sma" | "ema" | "rsi" | "macd" | "boll"; title: string; points: number; max: number; tone: Tone; text: string }
export interface Technical {
  date: string; price: number; score: number; trend: "op" | "ned" | "blandet"; items: TechItem[];
  values: { sma50: number | null; sma200: number | null; ema20: number | null; rsi: number | null; macd: number | null; signal: number | null; hist: number | null; upper: number | null; lower: number | null; pctB: number | null; bandwidth: number | null; squeeze: boolean };
  levels: { support: number[]; resistance: number[] };
}

const at = (s: Series, i: number) => (i >= 0 ? s[i] ?? null : null);
const r = (v: number | null, d = 2) => (v == null ? null : Math.round(v * 10 ** d) / 10 ** d);
const tone = (p: number, max: number): Tone => (p >= max * 0.65 ? "pos" : p <= max * 0.35 ? "neg" : "neutral");
/** Dage siden to serier sidst krydsede (null = ikke inden for `within` dage). Positivt fortegn = a krydsede op over b. */
function lastCross(a: Series, b: Series, end: number, within: number): { days: number; up: boolean } | null {
  for (let i = end; i > Math.max(0, end - within); i--) {
    const d0 = at(a, i - 1) != null && at(b, i - 1) != null ? at(a, i - 1)! - at(b, i - 1)! : null, d1 = at(a, i) != null && at(b, i) != null ? at(a, i)! - at(b, i)! : null;
    if (d0 != null && d1 != null && Math.sign(d0) !== Math.sign(d1) && d1 !== 0) return { days: end - i, up: d1 > 0 };
  }
  return null;
}
const ago = (d: number) => (d === 0 ? "i dag" : d === 1 ? "i går" : `for ${d} handelsdage siden`);
/** Støtte = lokale bunde under kursen, modstand = lokale toppe over (seneste halve år, 10 dage til hver side). */
function swingLevels(c: readonly number[], price: number) {
  const from = Math.max(10, c.length - 126), lows: number[] = [], highs: number[] = [];
  for (let i = from; i < c.length - 3; i++) {
    const win = c.slice(Math.max(0, i - 10), i + 11);
    if (c[i] === Math.min(...win) && c[i]! < price) lows.push(c[i]!);
    if (c[i] === Math.max(...win) && c[i]! > price) highs.push(c[i]!);
  }
  return { support: [...new Set(lows.sort((a, b) => b - a))].slice(0, 3), resistance: [...new Set(highs.sort((a, b) => a - b))].slice(0, 3) };
}

export function technicalAnalysis(chart: { c: number[]; d: string[]; price: number; currency?: string }): Technical {
  const c = chart.c, i = c.length - 1, price = chart.price || c[i]!, f = (v: number | null) => (v == null ? "–" : fmtPrice(v));
  const s50 = smaSeries(c, 50), s200 = smaSeries(c, 200), e20 = emaSeries(c, 20), rs = rsiSeries(c), m = macdSeries(c), bb = bollingerSeries(c);
  const sma50 = at(s50, i), sma200 = at(s200, i), ema20 = at(e20, i), rsi = at(rs, i), rsi5 = at(rs, i - 5);
  const items: TechItem[] = [];

  // SMA 50/200 – langsigtet trend (30 point)
  let p = 0; const parts: string[] = [];
  if (sma200 != null) {
    if (price > sma200) { p += 10; parts.push(`Kursen (${f(price)}) ligger over 200-dages snittet (${f(sma200)}) – langsigtet optrend.`); } else parts.push(`Kursen (${f(price)}) ligger under 200-dages snittet (${f(sma200)}) – langsigtet nedtrend.`);
    if (sma50 != null && sma50 > sma200) p += 10;
    const old = at(s200, i - 20); if (old != null && sma200 > old) { p += 5; parts.push("200-dages snittet stiger."); } else parts.push("200-dages snittet falder eller er fladt.");
    const x = lastCross(s50, s200, i, 30);
    if (x) parts.push(x.up ? `"Golden cross": 50-dages snittet krydsede op over 200-dages snittet ${ago(x.days)}.` : `"Death cross": 50-dages snittet krydsede ned under 200-dages snittet ${ago(x.days)}.`);
    else if (sma50 != null) parts.push(sma50 > sma200 ? "50-dages snittet ligger over 200-dages snittet." : "50-dages snittet ligger under 200-dages snittet.");
  } else parts.push("For kort kurshistorik til 200-dages snit.");
  if (sma50 != null && price > sma50) p += 5;
  items.push({ id: "sma", title: "SMA 50/200 – trend", points: p, max: 30, tone: sma200 == null ? "neutral" : tone(p, 30), text: parts.join(" ") });

  // MACD – momentum (20 point)
  const mv = at(m.macd, i), sv = at(m.signal, i), hv = at(m.hist, i), h3 = at(m.hist, i - 3);
  p = 0; const mp: string[] = [];
  if (mv != null && sv != null) {
    if (mv > sv) { p += 8; mp.push("MACD ligger over signallinjen (positivt momentum)."); } else mp.push("MACD ligger under signallinjen (negativt momentum).");
    if (mv > 0) p += 6;
    const rising = hv != null && h3 != null && hv > h3;
    if (rising) p += 6;
    mp.push(mv > sv ? (rising ? "Det positive momentum tiltager." : "Det positive momentum aftager – trenden kan miste styrke.")
      : rising ? "Det negative momentum aftager – en vending kan være på vej." : "Det negative momentum tiltager.");
    const x = lastCross(m.macd, m.signal, i, 10);
    if (x) mp.push(x.up ? `Positiv krydsning (bullish) ${ago(x.days)}.` : `Negativ krydsning (bearish) ${ago(x.days)}.`);
  }
  items.push({ id: "macd", title: "MACD – momentum", points: p, max: 20, tone: mv == null ? "neutral" : tone(p, 20), text: mp.join(" ") || "For få data." });

  // Bollinger – placering og volatilitet (20 point)
  const up = at(bb.upper, i), lo = at(bb.lower, i), mid = at(bb.mid, i);
  const pctB = up != null && lo != null && up > lo ? (price - lo) / (up - lo) : null, bw = up != null && lo != null && mid ? (up - lo) / mid : null;
  const bws = c.map((_, k) => { const u = at(bb.upper, k), l = at(bb.lower, k), md = at(bb.mid, k); return u != null && l != null && md ? (u - l) / md : null; }).slice(-120).filter((x): x is number => x != null);
  const squeeze = bw != null && bws.length > 40 && bws.filter((x) => x < bw).length / bws.length < 0.15;
  const uptrend = sma200 != null && price > sma200;
  p = pctB == null ? 0 : pctB < 0 ? 8 : pctB < 0.2 ? (uptrend ? 14 : 7) : pctB <= 0.8 ? 14 : pctB <= 1 ? 12 : 6;
  const bp = pctB == null ? "For få data." : [
    pctB < 0 ? "Kursen er under det nederste bånd – usædvanligt langt nede; ofte følger et rekyl, men det kan også være starten på et større fald."
      : pctB < 0.2 ? `Kursen er tæt på det nederste bånd (${f(lo)}).${uptrend ? " I en optrend kan det være et muligt indgangsniveau." : ""}`
      : pctB > 1 ? "Kursen er over det øverste bånd – strakt opad; risiko for et tilbagefald."
      : pctB > 0.8 ? `Kursen er tæt på det øverste bånd (${f(up)}).` : `Kursen ligger midt i båndet (${f(lo)}–${f(up)}).`,
    squeeze ? "Båndet er usædvanligt smalt (\"squeeze\") – en større kursbevægelse kan være på vej, men retningen er ukendt." : bw != null && bws.length && bw > bws.slice().sort((a, b) => a - b)[Math.floor(bws.length * 0.85)]! ? "Volatiliteten er usædvanligt høj." : "",
  ].filter(Boolean).join(" ");
  items.push({ id: "boll", title: "Bollinger Bands – volatilitet", points: p, max: 20, tone: pctB == null ? "neutral" : tone(p, 20), text: bp });

  // EMA 20 – kort trend (15 point)
  const e5 = at(e20, i - 5); p = 0;
  if (ema20 != null) { if (price > ema20) p += 8; if (e5 != null && ema20 > e5) p += 7; }
  const agrees = ema20 != null && sma200 != null && (price > ema20) === (price > sma200);
  items.push({ id: "ema", title: "EMA 20 – kort trend", points: p, max: 15, tone: ema20 == null ? "neutral" : tone(p, 15),
    text: ema20 == null ? "For få data." : `Kursen ligger ${price > ema20 ? "over" : "under"} EMA 20 (${f(ema20)}), som ${e5 != null && ema20 > e5 ? "stiger" : "falder"}. ${sma200 == null ? "" : agrees ? "Den korte trend understøtter den lange." : "Den korte trend går imod den lange – mulig tidlig trendændring."}` });

  // RSI – overkøbt/oversolgt (15 point)
  p = rsi == null ? 0 : rsi < 30 ? 9 : rsi < 45 ? 6 : rsi < 60 ? 11 : rsi <= 70 ? 13 : 5;
  if (rsi != null && rsi5 != null && rsi5 < 35 && rsi > rsi5 + 3) p = Math.min(15, p + 3);
  items.push({ id: "rsi", title: "RSI 14 – overkøbt/oversolgt", points: p, max: 15, tone: rsi == null ? "neutral" : tone(p, 15),
    text: rsi == null ? "For få data." : `RSI er ${Math.round(rsi)}${rsi5 != null ? ` (${Math.round(rsi5)} for en uge siden)` : ""}. ${rsi < 30 ? "Oversolgt – kursen er faldet usædvanligt hurtigt; der kan komme en genopretning, men der er ingen garanti." : rsi > 70 ? "Overkøbt – kursen er steget usædvanligt hurtigt; risiko for et tilbagefald." : rsi >= 50 ? "Neutralt til positivt momentum." : "Neutralt til svagt momentum."}${rsi5 != null && rsi5 < 35 && rsi > rsi5 + 3 ? " RSI er på vej op fra et lavt niveau – muligt momentumskifte." : ""}` });

  const score = items.reduce((a, x) => a + x.points, 0);
  const trend = sma200 == null || sma50 == null ? "blandet" : price > sma200 && sma50 > sma200 ? "op" : price < sma200 && sma50 < sma200 ? "ned" : "blandet";
  return {
    date: chart.d[i] ?? "", price, score, trend, items, levels: swingLevels(c, price),
    values: { sma50: r(sma50), sma200: r(sma200), ema20: r(ema20), rsi: r(rsi, 1), macd: r(mv, 3), signal: r(sv, 3), hist: r(hv, 3), upper: r(up), lower: r(lo), pctB: r(pctB), bandwidth: r(bw, 3), squeeze },
  };
}

/** Seneste dags volumen i forhold til snittet af de foregående `n` dage (1,5 = 50 % mere end normalt). Null uden volumendata. */
export function volumeRatio(v: readonly number[] | undefined, n = 50): number | null {
  if (!v || v.length < 21) return null;
  const last = v[v.length - 1]!, prev = v.slice(-n - 1, -1).filter((x) => x > 0);
  if (!(last > 0) || prev.length < 20) return null;
  return Math.round((last / (prev.reduce((a, b) => a + b, 0) / prev.length)) * 100) / 100;
}
