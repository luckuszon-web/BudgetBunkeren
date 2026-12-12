// Alarmmotor til Smart Watchlist. Rene funktioner uden afhængigheder – bruges af serveren (stock-watch-run.ts)
// og af appen (tekster, validering af AI-forslag, tests i app/src/__tests__/stock-alerts.test.ts).
// Kun afsluttede handelsdage tæller; forældede data udløser aldrig en alarm.
import { bollingerSeries, emaSeries, macdSeries, rsiSeries, smaSeries, technicalAnalysis } from "./indicators.ts";

export const IND_OPS = {
  price: ["above", "below", "crossUp", "crossDown", "between", "outside"],
  change: ["riseBy", "fallBy"],
  dayMove: ["moveBy"],
  rsi: ["above", "below", "crossUp", "crossDown"],
  macd: ["bullishCross", "bearishCross"],
  ema20: ["above", "below", "crossUp", "crossDown"],
  sma50: ["above", "below", "crossUp", "crossDown"],
  sma200: ["above", "below", "crossUp", "crossDown"],
  cross: ["golden", "death"],
  bollinger: ["touchUpper", "touchLower", "breakUp", "breakDown"],
  volatility: ["widen", "narrow"],
  trend: ["turnUp", "turnDown"],
  score: ["above", "below", "riseBy", "fallBy"],
  news: ["negative", "positive", "noNegative"],
} as const;
export type Ind = keyof typeof IND_OPS;
export type Op = (typeof IND_OPS)[Ind][number];
export const IND_LIST = Object.keys(IND_OPS) as Ind[];
export const OP_LIST = [...new Set(Object.values(IND_OPS).flat())] as Op[];
/** Indikatorer, der skal have en værdi (tal). `price between/outside` skal også have value2. */
const NEEDS_VALUE: Ind[] = ["price", "change", "dayMove", "rsi", "score"];
const EVENT_OPS: Op[] = ["crossUp", "crossDown", "bullishCross", "bearishCross", "golden", "death", "turnUp", "turnDown", "negative", "positive", "breakUp", "breakDown"];

export interface Cond { ind: Ind; op: Op; value?: number; value2?: number }
export interface Rule { conds: Cond[]; mode: "all" | "any" | "atLeast"; n?: number; tf: "daily" | "weekly"; base?: number; baseScore?: number }
export interface AlertState { bar?: string; met?: boolean; checkedAt?: string; source?: string; price?: number }
export interface NewsSignal { date: string; impact: "positiv" | "negativ" | "neutral"; important: boolean; title: string }

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
/** Gyldig regel (fra AI eller bruger) – eller null. Ukendte indikatorer/betingelser og manglende værdier afvises. */
export function validRule(x: unknown): Rule | null {
  const r = x as Partial<Rule> | null;
  if (!r || !Array.isArray(r.conds) || !r.conds.length || r.conds.length > 6) return null;
  const conds: Cond[] = [];
  for (const c of r.conds as Partial<Cond>[]) {
    const ind = c?.ind as Ind, op = c?.op as Op;
    if (!IND_LIST.includes(ind) || !(IND_OPS[ind] as readonly string[]).includes(op)) return null;
    const value = num(c.value), value2 = num(c.value2);
    if (NEEDS_VALUE.includes(ind) && value == null) return null;
    if ((op === "between" || op === "outside") && value2 == null) return null;
    if (ind === "rsi" && (value! < 0 || value! > 100)) return null;
    if ((ind === "change" || ind === "dayMove") && !(value! > 0)) return null;
    conds.push({ ind, op, ...(value != null ? { value } : {}), ...(value2 != null ? { value2 } : {}) });
  }
  const mode = r.mode === "any" || r.mode === "atLeast" ? r.mode : "all";
  const n = mode === "atLeast" ? Math.max(1, Math.min(conds.length, Math.round(num(r.n) ?? 1))) : undefined;
  return { conds, mode, ...(n ? { n } : {}), tf: r.tf === "weekly" ? "weekly" : "daily", ...(num(r.base) ? { base: r.base } : {}), ...(num(r.baseScore) != null ? { baseScore: r.baseScore } : {}) };
}

const f = (v?: number) => (v == null ? "?" : v.toLocaleString("da-DK", { maximumFractionDigits: v >= 1000 ? 0 : 2, minimumFractionDigits: v >= 1000 || Number.isInteger(v) ? 0 : 2 }));
const MA = { ema20: "EMA 20", sma50: "SMA 50", sma200: "SMA 200" } as const;
/** Kort, forståelig tekst for én betingelse. */
export function describeCond(c: Cond, cur = ""): string {
  const p = (v?: number) => `${f(v)}${cur ? " " + cur : ""}`;
  switch (c.ind) {
    case "price": return { above: `Kurs over ${p(c.value)}`, below: `Kurs under ${p(c.value)}`, crossUp: `Kursen bryder op over ${p(c.value)}`, crossDown: `Kursen falder ned under ${p(c.value)}`,
      between: `Kurs mellem ${p(c.value)} og ${p(c.value2)}`, outside: `Kurs uden for ${p(c.value)}–${p(c.value2)}` }[c.op as "above"] ?? "";
    case "change": return `Kursen ${c.op === "riseBy" ? "stiger" : "falder"} ${f(c.value)} %`;
    case "dayMove": return `Dagligt udsving på mindst ${f(c.value)} %`;
    case "rsi": return { above: `RSI over ${f(c.value)}`, below: `RSI under ${f(c.value)}`, crossUp: `RSI krydser op over ${f(c.value)}`, crossDown: `RSI krydser ned under ${f(c.value)}` }[c.op as "above"] ?? "";
    case "macd": return c.op === "bullishCross" ? "MACD: positivt kryds (bullish)" : "MACD: negativt kryds (bearish)";
    case "ema20": case "sma50": case "sma200": return { above: `Kurs over ${MA[c.ind]}`, below: `Kurs under ${MA[c.ind]}`, crossUp: `Kursen krydser op over ${MA[c.ind]}`, crossDown: `Kursen krydser ned under ${MA[c.ind]}` }[c.op as "above"] ?? "";
    case "cross": return c.op === "golden" ? "Golden cross (SMA 50 op over SMA 200)" : "Death cross (SMA 50 ned under SMA 200)";
    case "bollinger": return { touchUpper: "Kursen rammer øvre Bollinger-bånd", touchLower: "Kursen rammer nedre Bollinger-bånd", breakUp: "Kursen bryder op over Bollinger-båndet", breakDown: "Kursen bryder ned under Bollinger-båndet" }[c.op as "touchUpper"] ?? "";
    case "volatility": return c.op === "widen" ? "Volatiliteten stiger markant" : "Volatiliteten er usædvanligt lav (squeeze)";
    case "trend": return c.op === "turnUp" ? "Trenden vender op" : "Trenden vender ned";
    case "score": return { above: `Teknisk score over ${f(c.value)}`, below: `Teknisk score under ${f(c.value)}`, riseBy: `Teknisk score stiger ${f(c.value)} point`, fallBy: `Teknisk score falder ${f(c.value)} point` }[c.op as "above"] ?? "";
    case "news": return c.op === "negative" ? "Væsentlig negativ nyhed" : c.op === "positive" ? "Væsentlig positiv nyhed" : "Ingen væsentlige negative nyheder (7 dage)";
  }
}
export function describeRule(r: Rule, cur = ""): string {
  const parts = r.conds.map((c) => describeCond(c, cur));
  const body = parts.length === 1 ? parts[0]! : r.mode === "any" ? parts.join(" ELLER ") : r.mode === "atLeast" ? `Mindst ${r.n} af: ${parts.join(" · ")}` : parts.join(" OG ");
  return r.tf === "weekly" ? `${body} (ugentligt)` : body;
}

/** Ugentlige lukkekurser (sidste kurs i hver uge). Den igangværende uge tælles kun med, hvis seneste dag er en fredag. */
export function weekly(d: readonly string[], c: readonly number[]) {
  const wk = (s: string) => { const t = Date.parse(s + "T00:00:00Z"), day = (new Date(t).getUTCDay() + 6) % 7; return new Date(t - day * 864e5).toISOString().slice(0, 10); };
  const od: string[] = [], oc: number[] = [];
  d.forEach((x, i) => { const k = wk(x); if (od.length && wk(od[od.length - 1]!) === k) { od[od.length - 1] = x; oc[oc.length - 1] = c[i]!; } else { od.push(x); oc.push(c[i]!); } });
  if (od.length && new Date(od[od.length - 1]! + "T00:00:00Z").getUTCDay() !== 5) { od.pop(); oc.pop(); }
  return { d: od, c: oc };
}
const trendAt = (c: readonly number[], s50: (number | null)[], s200: (number | null)[], i: number) => {
  const a = s50[i], b = s200[i];
  return a == null || b == null ? "blandet" : c[i]! > b && a > b ? "op" : c[i]! < b && a < b ? "ned" : "blandet";
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);

export interface EvalInput { d: readonly string[]; c: readonly number[]; today: string; news?: readonly NewsSignal[]; currency?: string }
export interface EvalResult { fire: boolean; met: boolean; stale?: boolean; lines: string[]; state: AlertState }

/** Afgør, om en alarm skal udløses ved seneste afsluttede handelsdag. `prev` = tilstand fra sidste kørsel. */
export function evaluateRule(rule: Rule, input: EvalInput, prev: AlertState | null | undefined): EvalResult {
  const s = rule.tf === "weekly" ? weekly(input.d, input.c) : { d: [...input.d], c: [...input.c] };
  const i = s.c.length - 1, last = input.d[input.d.length - 1] ?? "";
  if (i < 1 || !last || daysBetween(last, input.today) > 6) return { fire: false, met: false, stale: true, lines: [], state: { ...(prev ?? {}) } };
  const bar = s.d[i]!;
  if (prev?.bar === bar) return { fire: false, met: !!prev.met, lines: [], state: prev };
  const c = s.c, price = c[i]!, W = rule.conds.length > 1 ? 5 : 1;   // i kombinationer tæller et kryds de seneste 5 perioder
  const lazy = <T,>(fn: () => T) => { let v: T | undefined; return () => (v ??= fn()); };
  const s50 = lazy(() => smaSeries(c, 50)), s200 = lazy(() => smaSeries(c, 200)), e20 = lazy(() => emaSeries(c, 20)), rs = lazy(() => rsiSeries(c)), mc = lazy(() => macdSeries(c)), bb = lazy(() => bollingerSeries(c));
  const ma = (k: "ema20" | "sma50" | "sma200") => (k === "ema20" ? e20() : k === "sma50" ? s50() : s200());
  const crossed = (a: (k: number) => number | null, b: (k: number) => number | null, up: boolean) => {
    for (let k = i; k > Math.max(0, i - W); k--) { const x0 = a(k - 1), y0 = b(k - 1), x1 = a(k), y1 = b(k); if (x0 == null || y0 == null || x1 == null || y1 == null) continue; if (up ? x0 <= y0 && x1 > y1 : x0 >= y0 && x1 < y1) return true; }
    return false;
  };
  const px = (k: number) => c[k] ?? null, val = (v?: number) => () => v ?? null;
  const tech = lazy(() => technicalAnalysis({ c: [...c], d: s.d, price }).score), techPrev = lazy(() => technicalAnalysis({ c: c.slice(0, -1), d: s.d.slice(0, -1), price: c[i - 1]! }).score);
  const news = input.news ?? [], since = prev?.bar ?? s.d[Math.max(0, i - W)]!;

  const one = (q: Cond): boolean => {
    switch (q.ind) {
      case "price": return q.op === "above" ? price > q.value! : q.op === "below" ? price < q.value! : q.op === "crossUp" ? crossed(px, val(q.value), true) : q.op === "crossDown" ? crossed(px, val(q.value), false)
        : q.op === "between" ? price >= Math.min(q.value!, q.value2!) && price <= Math.max(q.value!, q.value2!) : price < Math.min(q.value!, q.value2!) || price > Math.max(q.value!, q.value2!);
      case "change": { const base = rule.base; if (!base) return false; const ch = (price / base - 1) * 100; return q.op === "riseBy" ? ch >= q.value! : ch <= -q.value!; }
      case "dayMove": return Math.abs((price / c[i - 1]! - 1) * 100) >= q.value!;
      case "rsi": { const r = rs(); return q.op === "above" ? (r[i] ?? 0) > q.value! : q.op === "below" ? (r[i] ?? 100) < q.value! : crossed((k) => r[k] ?? null, val(q.value), q.op === "crossUp"); }
      case "macd": { const m = mc(); return crossed((k) => m.macd[k] ?? null, (k) => m.signal[k] ?? null, q.op === "bullishCross"); }
      case "ema20": case "sma50": case "sma200": { const m = ma(q.ind), v = m[i]; if (v == null) return false;
        return q.op === "above" ? price > v : q.op === "below" ? price < v : crossed(px, (k) => m[k] ?? null, q.op === "crossUp"); }
      case "cross": return crossed((k) => s50()[k] ?? null, (k) => s200()[k] ?? null, q.op === "golden");
      case "bollinger": { const { upper: u, lower: l } = bb(); if (u[i] == null || l[i] == null) return false;
        return q.op === "touchUpper" ? price >= u[i]! * 0.995 : q.op === "touchLower" ? price <= l[i]! * 1.005 : q.op === "breakUp" ? crossed(px, (k) => u[k] ?? null, true) : crossed(px, (k) => l[k] ?? null, false); }
      case "volatility": { const { upper: u, lower: l, mid } = bb(); const bw = (k: number) => (u[k] == null || l[k] == null || !mid[k] ? null : (u[k]! - l[k]!) / mid[k]!);
        const hist = Array.from({ length: Math.min(120, i) }, (_, k) => bw(i - k)).filter((x): x is number => x != null).sort((a, b) => a - b), now = bw(i);
        if (now == null || hist.length < 40) return false;
        return q.op === "widen" ? now >= hist[Math.floor(hist.length * 0.85)]! : now <= hist[Math.floor(hist.length * 0.15)]!; }
      case "trend": { for (let k = i; k > Math.max(1, i - W); k--) { const a = trendAt(c, s50(), s200(), k - 1), b = trendAt(c, s50(), s200(), k); if (a !== b && b === (q.op === "turnUp" ? "op" : "ned")) return true; } return false; }
      case "score": return q.op === "above" ? tech() > q.value! : q.op === "below" ? tech() < q.value! : q.op === "riseBy" ? tech() - (rule.baseScore ?? techPrev()) >= q.value! : (rule.baseScore ?? techPrev()) - tech() >= q.value!;
      case "news": { const imp = news.filter((n) => n.important);
        if (q.op === "noNegative") return !imp.some((n) => n.impact === "negativ" && daysBetween(n.date, input.today) <= 7);
        return imp.some((n) => n.impact === (q.op === "negative" ? "negativ" : "positiv") && n.date > since); }
    }
  };
  const results = rule.conds.map(one), hits = results.filter(Boolean).length;
  const met = rule.mode === "any" ? hits > 0 : rule.mode === "atLeast" ? hits >= (rule.n ?? 1) : hits === rule.conds.length;
  // Niveau-betingelser udløser kun ved skift fra "ikke opfyldt" til "opfyldt" (ingen besked hver dag); kryds er hændelser i sig selv
  const eventOnly = rule.conds.every((q) => (EVENT_OPS as string[]).includes(q.op));
  const fire = met && (eventOnly || !prev?.met);
  const lines = rule.conds.filter((_, k) => results[k]).map((q) => describeCond(q, input.currency));
  return { fire, met, lines, state: { bar, met, price, checkedAt: input.today } };
}

const ITEM_NAMES: Record<string, string> = { sma: "trend (SMA)", macd: "MACD", boll: "Bollinger", ema: "EMA 20", rsi: "RSI" };
export interface Signal {
  bar?: string; score?: number; trend?: string; items?: Record<string, number>; notifiedScore?: number;
  newsSeen?: string[]; news?: NewsSignal[]; quarter?: string; checkedAt?: string; source?: string;
}

/** Ændring i teknisk score/trend siden sidste besked → tekst (eller null). Første gang gemmes kun. Ren funktion (testes i appen). */
export function analysisChange(prev: Signal | null, now: { score: number; trend: string; items: Record<string, number> }): string | null {
  if (!prev || prev.score == null) return null;
  const base = prev.notifiedScore ?? prev.score, diff = now.score - base, out: string[] = [];
  if (Math.abs(diff) >= 15) {
    const moved = Object.entries(now.items).map(([k, v]) => [k, v - (prev.items?.[k] ?? v)] as const).filter(([, d]) => Math.abs(d) >= 3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .map(([k, d]) => `${ITEM_NAMES[k] ?? k} ${d > 0 ? "+" : "−"}${Math.abs(d)}`);
    out.push(`Teknisk score ${base} → ${now.score}${moved.length ? ` (${moved.join(", ")})` : ""}`);
  }
  if (prev.trend && prev.trend !== now.trend && now.trend !== "blandet") out.push(now.trend === "op" ? "Trenden er vendt op (kurs og SMA 50 over SMA 200)" : "Trenden er vendt ned (kurs og SMA 50 under SMA 200)");
  return out.length ? out.join(" · ") : null;
}

/** AI-svar har altid value/value2 (0 = bruges ikke). Fjern dem, hvor betingelsen ikke bruger dem, og afvis 0 hvor der skal et tal. */
export function cleanAiRule(x: { conds?: unknown; mode?: unknown; n?: unknown; tf?: unknown }): Rule | null {
  if (!Array.isArray(x?.conds)) return null;
  const conds = (x.conds as Partial<Cond>[]).map((c) => {
    const two = c?.op === "between" || c?.op === "outside", one = two || NEEDS_VALUE.includes(c?.ind as Ind);
    if (one && !(Number(c.value) > 0)) return null;
    if (two && !(Number(c.value2) > 0)) return null;
    return { ind: c.ind, op: c.op, ...(one ? { value: c.value } : {}), ...(two ? { value2: c.value2 } : {}) };
  });
  return conds.some((c) => !c) ? null : validRule({ conds, mode: x.mode, n: x.n, tf: x.tf });
}
