/** Smart Watchlist – tekster til alarm-editoren, niveau-alarmer (køb/mål/stop) og filtre. Rene funktioner. */
import { describeRule, IND_OPS, validRule, type Cond, type Ind, type Op, type Rule } from "../../../supabase/functions/_shared/stock-alerts.ts";
import type { AlertDraft, StockAlert, WatchItem } from "@/services/schemas-stock-watch";
import type { ListScore } from "./stock-ranking";

export const IND_LABEL: Record<Ind, string> = {
  price: "Kurs", change: "Kursændring fra nu", dayMove: "Dagligt udsving", rsi: "RSI", macd: "MACD", ema20: "EMA 20", sma50: "SMA 50", sma200: "SMA 200",
  cross: "Golden/death cross", bollinger: "Bollinger-bånd", volatility: "Volatilitet", trend: "Trend", score: "Teknisk score", news: "Nyheder",
};
export const OP_LABEL: Record<Op, string> = {
  above: "over", below: "under", crossUp: "krydser op over", crossDown: "krydser ned under", between: "mellem", outside: "uden for",
  riseBy: "stiger mindst (%)", fallBy: "falder mindst (%)", moveBy: "mindst (%)", bullishCross: "positivt kryds", bearishCross: "negativt kryds",
  golden: "golden cross", death: "death cross", touchUpper: "rammer øvre bånd", touchLower: "rammer nedre bånd", breakUp: "bryder op over båndet", breakDown: "bryder ned under båndet",
  widen: "stiger markant", narrow: "er usædvanligt lav", turnUp: "vender op", turnDown: "vender ned", negative: "væsentlig negativ", positive: "væsentlig positiv", noNegative: "ingen negative (7 dage)",
};
export const opsOf = (ind: Ind) => IND_OPS[ind] as readonly Op[];
/** Hvor mange tal betingelsen skal have (0, 1 eller 2). */
export const valuesOf = (c: Pick<Cond, "ind" | "op">) => (c.op === "between" || c.op === "outside" ? 2 : ["price", "change", "dayMove", "rsi", "score"].includes(c.ind) ? 1 : 0);
/** Standardværdi, når man vælger en ny indikator (kurs = nuværende kurs). */
export function defaultCond(ind: Ind, price: number | null): Cond {
  const op = opsOf(ind)[0]!, round = (v: number) => Number(v.toPrecision(3));
  const value = ind === "price" ? (price ? round(price) : 100) : ind === "rsi" ? 30 : ind === "score" ? (op === "above" ? 70 : 15) : ind === "change" ? 10 : ind === "dayMove" ? 5 : undefined;
  return { ind, op, ...(value != null ? { value } : {}) };
}
/** Skifter betingelse og sørger for, at der er de tal, den kræver. */
export function setOp(c: Cond, op: Op, price: number | null): Cond {
  const n = valuesOf({ ind: c.ind, op }), v = c.value ?? defaultCond(c.ind, price).value;
  return { ind: c.ind, op, ...(n >= 1 && v != null ? { value: v } : {}), ...(n === 2 ? { value2: c.value2 ?? Number(((v ?? 100) * 1.1).toPrecision(3)) } : {}) };
}
/** Regel fra formularen – "kursændring" og "score stiger/falder" måles fra nu (base gemmes). */
export function buildRule(conds: Cond[], mode: Rule["mode"], n: number, tf: Rule["tf"], price: number | null, techScore: number | null): Rule | null {
  return validRule({ conds, mode, n, tf, ...(price && conds.some((c) => c.ind === "change") ? { base: price } : {}),
    ...(techScore != null && conds.some((c) => c.ind === "score" && (c.op === "riseBy" || c.op === "fallBy")) ? { baseScore: techScore } : {}) });
}
export const kindOf = (r: Rule): AlertDraft["kind"] => (r.conds.length > 1 ? "combined" : r.conds[0]!.ind === "price" || r.conds[0]!.ind === "change" || r.conds[0]!.ind === "dayMove" ? "price" : r.conds[0]!.ind === "news" ? "news" : r.conds[0]!.ind === "score" ? "analysis" : "technical");

/** Alarmer for køb/mål/stop-niveauerne på en aktie (kun dem, der er udfyldt og ikke findes i forvejen). */
export function levelAlerts(w: Pick<WatchItem, "symbol" | "buy_price" | "target_price" | "stop_loss" | "currency">, existing: readonly StockAlert[]): AlertDraft[] {
  const out: AlertDraft[] = [], has = (op: Op, v: number) => existing.some((a) => a.rule.conds.length === 1 && a.rule.conds[0]!.ind === "price" && a.rule.conds[0]!.op === op && a.rule.conds[0]!.value === v);
  const add = (title: string, op: Op, v: number | null, purpose: string, priority: AlertDraft["priority"]) => {
    if (v == null || !(v > 0) || has(op, v)) return;
    const rule: Rule = { conds: [{ ind: "price", op, value: v }], mode: "all", tf: "daily" };
    out.push({ symbol: w.symbol, title, kind: "price", rule, repeat: false, priority, purpose, reason: describeRule(rule, w.currency) });
  };
  add("Købsniveau nået", "below", w.buy_price, "Køb", "normal");
  add("Kursmål nået", "above", w.target_price, "Overvej at tage gevinst", "normal");
  add("Stop-loss ramt", "below", w.stop_loss, "Risiko", "hoej");
  return out;
}

/** Købsalarm = kursen skal ned/ind i et niveau, RSI lav, eller formålet nævner køb. */
export const isBuyAlert = (a: Pick<StockAlert, "rule" | "purpose">) => /køb/i.test(a.purpose)
  || a.rule.conds.some((c) => (c.ind === "price" && (c.op === "below" || c.op === "crossDown" || c.op === "between")) || (c.ind === "rsi" && (c.op === "below" || c.op === "crossUp")));
export const recentlyFired = (a: Pick<StockAlert, "last_fired_at">, today: string, days = 7) => !!a.last_fired_at && Date.parse(today) - Date.parse(a.last_fired_at.slice(0, 10)) <= days * 864e5;

export const WATCH_FILTERS = [["alle", "Alle"], ["ejer", "Ejede"], ["watch", "Watchlist"], ["stjerne", "Stjerne"], ["kritisk", "Kritisk"], ["koeb", "Købsalarmer"], ["udloest", "Udløst"], ["positive", "Positive"], ["negative", "Negative"]] as const;
export type WatchFilter = (typeof WATCH_FILTERS)[number][0];
/** Er aktien med i filteret? Positive/negative = score ≥ 65 / ≤ 40 eller væsentlig nyhed den seneste uge. */
export function inFilter(f: WatchFilter, w: WatchItem, alerts: readonly StockAlert[], score: ListScore | undefined, today: string): boolean {
  const news = (w.signal?.news ?? []).filter((n) => n.important && Date.parse(today) - Date.parse(n.date) <= 7 * 864e5);
  switch (f) {
    case "alle": return true;
    case "koeb": return alerts.some((a) => a.active && isBuyAlert(a));
    case "positive": return (score?.value ?? 0) >= 65 || news.some((n) => n.impact === "positiv");
    case "negative": return (score != null && score.value <= 40) || news.some((n) => n.impact === "negativ");
    case "udloest": return alerts.some((a) => recentlyFired(a, today));
    case "ejer": return w.status === "ejer";
    case "watch": return w.status === "interessant" || w.status === "afventer";
    case "stjerne": return w.starred || w.status === "stjerne";
    case "kritisk": return w.status === "ejer" && w.report?.level === "kritisk";
  }
}
export const STATUS_LABEL = { interessant: "Watchlist", afventer: "Afventer køb", ejer: "Ejer", stjerne: "Stjerne" } as const;
export const PRIORITY_LABEL = { hoej: "Høj", normal: "Normal", lav: "Lav" } as const;
