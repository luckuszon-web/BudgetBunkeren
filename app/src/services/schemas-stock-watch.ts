/** Zod-skemaer for Smart Watchlist (migration 025: stock_watch + stock_alerts). Reglerne valideres med serverens egen motor. */
import { z } from "zod";
import { validRule, type Rule } from "../../../supabase/functions/_shared/stock-alerts.ts";

/** interessant/afventer = Watchlist, ejer = Ejede aktier, stjerne = kun stjernemarkeret (prioriteret i overblikket, ingen watchlist). */
export const WATCH_STATUS = ["interessant", "afventer", "ejer", "stjerne"] as const;
export const PRIORITIES = ["hoej", "normal", "lav"] as const;
export const ALERT_KINDS = ["price", "technical", "analysis", "news", "combined"] as const;
export type WatchStatus = (typeof WATCH_STATUS)[number];
export type Priority = (typeof PRIORITIES)[number];
export type AlertKind = (typeof ALERT_KINDS)[number];

const num = z.coerce.number().finite().nullish().transform((v) => v ?? null);
const str = z.string().nullish().transform((v) => v ?? "");
const SymbolSchema = z.string().regex(/^[A-Za-z0-9.\-^=]{1,20}$/);
export const RuleSchema = z.unknown().transform((v, ctx) => { const r = validRule(v); if (!r) { ctx.addIssue({ code: "custom", message: "Ugyldig alarmregel" }); return z.NEVER; } return r; });

/** Serverens seneste tjek (stock-alerts.ts `Signal`) – kun det appen viser. */
export const SignalSchema = z.object({
  score: z.number().optional(), trend: z.string().optional(), checkedAt: z.string().optional(), source: z.string().optional(), quarter: z.string().optional(),
  news: z.array(z.object({ date: z.string(), impact: z.enum(["positiv", "negativ", "neutral"]), important: z.boolean(), title: z.string() })).catch([]).optional(),
}).passthrough().nullish().catch(null).transform((v) => v ?? null);

/** Sammendrag af seneste fulde analyse (gemmes, så watchlisten kan vise score/anbefaling og se ændringer). */
export const LastAnalysisSchema = z.object({
  date: z.string(), score: z.number().nullable(), technical: z.number().nullable().catch(null), recommendation: z.string().catch(""), price: z.number().nullable().catch(null),
  suggestions: z.array(z.unknown()).catch([]).optional(),
}).nullish().catch(null).transform((v) => v ?? null);

/** Ugentlig AI-rapport for en ejet aktie (serveren, migration 027). level: ok | obs | kritisk. */
export const ReportSchema = z.object({
  date: z.string(), level: z.enum(["ok", "obs", "kritisk"]).catch("ok"), headline: z.string().max(200).catch(""), text: z.string().max(1200).catch(""),
  points: z.array(z.string().max(300)).max(6).catch([]),
}).nullish().catch(null).transform((v) => v ?? null);
export type StockReport = NonNullable<z.infer<typeof ReportSchema>>;

export const WatchSchema = z.object({
  symbol: SymbolSchema, name: str, currency: str, status: z.enum(WATCH_STATUS).catch("interessant"), note: str,
  buy_price: num, target_price: num, stop_loss: num, active: z.boolean().catch(true),
  last_analysis: LastAnalysisSchema, signal: SignalSchema, created_at: z.string().catch(""),
  starred: z.boolean().nullish().catch(false).transform((v) => !!v), report_muted: z.boolean().nullish().catch(false).transform((v) => !!v), report: ReportSchema,
});
export type WatchItem = z.infer<typeof WatchSchema>;
export type WatchDraft = Partial<Omit<WatchItem, "symbol" | "signal" | "created_at" | "report">> & { symbol: string };

export const AlertSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String), symbol: SymbolSchema, title: str, kind: z.enum(ALERT_KINDS).catch("price"),
  rule: RuleSchema, repeat: z.boolean().catch(false), active: z.boolean().catch(true), source: z.enum(["manual", "ai"]).catch("manual"),
  priority: z.enum(PRIORITIES).catch("normal"), reason: str, purpose: str, caveat: str,
  expires_at: z.string().nullish().transform((v) => v ?? null), last_fired_at: z.string().nullish().transform((v) => v ?? null),
  last_state: z.object({ met: z.boolean().optional(), checkedAt: z.string().optional(), stale: z.boolean().optional() }).passthrough().nullish().catch(null).transform((v) => v ?? null),
  created_at: z.string().catch(""),
});
export type StockAlert = z.infer<typeof AlertSchema>;
export interface AlertDraft {
  id?: string; symbol: string; title: string; kind: AlertKind; rule: Rule; repeat: boolean; active?: boolean; source?: "manual" | "ai";
  priority?: Priority; reason?: string; purpose?: string; caveat?: string; expires_at?: string | null;
}
