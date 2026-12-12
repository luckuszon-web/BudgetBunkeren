/**
 * Faste alarmforslag efter en analyse (virker også uden AI): købsniveau, RSI vender op, MACD-kryds, kursmål og stop-loss –
 * ud fra AI'ens købszone (hvis den findes) og ellers støtte/modstand og glidende snit. Rene funktioner; testes i stock-alert-ideas.test.ts.
 */
import type { AiAlertSuggestion, AiStock } from "@/services/schemas-stocks";
import type { StockAlert } from "@/services/schemas-stock-watch";
import type { Technical } from "./stock-technical";
import type { Cond, Rule } from "../../../supabase/functions/_shared/stock-alerts.ts";

/** Pæn afrunding af et kursniveau (2 betydende cifre efter størrelsen). */
export function niceLevel(v: number): number {
  const step = v >= 1000 ? 10 : v >= 200 ? 5 : v >= 50 ? 1 : v >= 10 ? 0.5 : 0.05;
  return Math.round(Math.round(v / step) * step * 100) / 100;
}
const rule = (...conds: Cond[]): Rule => ({ conds, mode: "all", tf: "daily" });
const idea = (title: string, r: Rule, o: Partial<AiAlertSuggestion>): AiAlertSuggestion =>
  ({ title, rule: r, priority: "normal", repeat: false, reason: "", purpose: "", caveat: "", expiresDays: 0, ...o });

export function alertIdeas(tech: Technical, ai: AiStock | null): AiAlertSuggestion[] {
  const p = tech.price, sup = tech.levels.support.filter((s) => s < p), res = tech.levels.resistance.filter((s) => s > p);
  const z = ai?.buyZone, zone = z && z.low > 0 && z.high > 0 ? { lo: Math.min(z.low, z.high), hi: Math.max(z.low, z.high) } : null;
  const below = [tech.values.sma50, tech.values.sma200].filter((v): v is number => v != null && v < p * 0.99);
  const buy = zone && zone.hi < p ? zone.hi : sup.length ? Math.max(...sup) : below.length ? Math.max(...below) : p * 0.93;
  const target = res.length ? Math.min(...res) : p * 1.15;
  const stopBase = sup.filter((s) => s < buy * 0.98);
  const stop = stopBase.length ? Math.max(...stopBase) * 0.98 : buy * 0.92;
  const out: AiAlertSuggestion[] = [
    idea("Interessant købsniveau", rule({ ind: "price", op: "below", value: niceLevel(buy) }), { priority: "hoej", purpose: "Køb",
      reason: zone ? "Øverst i AI'ens købszone." : sup.length ? "Nærmeste støtte under kursen – her har køberne tidligere taget over." : "Nærmeste glidende snit under kursen." }),
  ];
  if ((tech.values.rsi ?? 50) < 55) out.push(idea("Positivt teknisk signal", rule({ ind: "rsi", op: "crossUp", value: 30 }), { repeat: true, purpose: "Køb",
    reason: "Kan betyde, at aktien er ved at komme sig efter at have været oversolgt." }));
  out.push(idea("Trendvending", rule({ ind: "macd", op: "bullishCross" }), { repeat: true, purpose: "Momentum",
    reason: "MACD-linjen krydser over signallinjen – ofte et tidligt tegn på, at kursen vender op." }));
  out.push(idea("Kursmål", rule({ ind: "price", op: "above", value: niceLevel(target) }), { purpose: "Overvej at tage gevinst",
    reason: res.length ? "Nærmeste modstand over kursen – her er kursen før vendt ned." : "Ca. 15 % over nuværende kurs." }));
  out.push(idea("Stop-loss", rule({ ind: "price", op: "below", value: niceLevel(stop) }), { priority: "hoej", purpose: "Risiko",
    reason: "Lidt under støtten – bryder kursen herunder, er billedet blevet svagere." }));
  return out;
}

/** Findes der allerede en alarm med samme betingelse (og evt. tal)? */
export const alreadyActive = (s: AiAlertSuggestion, alerts: readonly Pick<StockAlert, "rule">[]) =>
  alerts.some((a) => a.rule.conds.length === s.rule.conds.length && a.rule.conds.every((c, i) => { const o = s.rule.conds[i]!; return c.ind === o.ind && c.op === o.op && (c.value ?? null) === (o.value ?? null); }));

/** Overskrift, knaptekst og forklaring til et forslag – kort som på et kort. */
export function presentIdea(s: AiAlertSuggestion, currency: string, fmt: (v: number, c: string) => string, describe: (r: Rule, c: string) => string) {
  const c = s.rule.conds, one = c.length === 1 ? c[0]! : null;
  if (one?.ind === "price" && one.value != null && (one.op === "below" || one.op === "above")) {
    const stop = /risiko|stop/i.test(s.purpose + s.title), buy = one.op === "below" && !stop;
    return { big: fmt(one.value, currency), editable: true, text: one.op === "below" ? `Besked, hvis kursen falder til ${fmt(one.value, currency)} eller lavere.` : `Besked, når kursen når ${fmt(one.value, currency)}.`,
      button: stop ? "Aktivér stop-loss-alarm" : buy ? "Aktivér købsalarm" : "Aktivér kursmålsalarm" };
  }
  const label = one?.ind === "rsi" ? "RSI-alarm" : one?.ind === "macd" ? "MACD-alarm" : "alarm";
  const big = one?.ind === "rsi" && one.op === "crossUp" ? `RSI krydser over ${one.value}` : one?.ind === "macd" && one.op === "bullishCross" ? "MACD bullish crossover" : describe(s.rule, currency);
  return { big, editable: c.some((x) => x.value != null), text: "", button: `Aktivér ${label}` };
}
