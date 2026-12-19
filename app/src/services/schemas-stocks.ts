/** Zod-skemaer til "Fuld analyse" af en aktie (regnskab, nyheder og AI-vurdering). */
import { z } from "zod";
import { cleanAiRule } from "../../../supabase/functions/_shared/stock-alerts.ts";

const n = z.number().finite();
const FIELDS = ["revenue", "netIncome", "ebit", "ebitda", "opCashFlow", "fcf", "debt", "cash", "currentAssets", "currentLiabilities", "equity", "shares",
  "grossProfit", "rnd", "dividendsPaid", "buybacks", "capex", "totalAssets", "interest", "investedCapital", "taxRate", "longDebt"] as const;
export type FundField = (typeof FIELDS)[number];
const RowSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  values: z.record(z.string(), z.unknown()).catch({}).transform((v) => Object.fromEntries(FIELDS.flatMap((k) => (typeof v[k] === "number" && Number.isFinite(v[k]) ? [[k, v[k]]] : []))) as Partial<Record<FundField, number>>),
});
export const FundamentalsSchema = z.object({
  currency: z.string().max(5).catch(""), annual: z.array(RowSchema).max(8).catch([]), quarterly: z.array(RowSchema).max(8).catch([]),
  evEbitda: n.nullable().catch(null), evEbitdaDate: z.string().max(10).catch(""),
});
export type Fundamentals = z.infer<typeof FundamentalsSchema>;
export const NewsSchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), publisher: z.string().max(60).catch(""), title: z.string().min(1).max(200), link: z.string().max(500).regex(/^(https:\/\/.*)?$/).catch("") });
export type StockNews = z.infer<typeof NewsSchema>;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** 10 års ugekurser + udbytter pr. aktie (kursvaluta). Datoer og kurser skal passe sammen, ellers droppes historikken. */
export const HistorySchema = z.object({
  d: z.array(day).max(700), c: z.array(n.positive()).max(700),
  dividends: z.array(z.object({ date: day, amount: n.positive() })).max(60).catch([]),
}).refine((h) => h.d.length === h.c.length && h.d.length >= 10);
export type PriceHistory = z.infer<typeof HistorySchema>;
export const AnalysisDataSchema = z.object({
  fundamentals: FundamentalsSchema.nullable().catch(null), news: z.array(z.unknown()).catch([]).transform((a) => a.flatMap((x) => { const p = NewsSchema.safeParse(x); return p.success ? [p.data] : []; }).slice(0, 12)),
  fx: n.positive().nullable().catch(null),
  history: HistorySchema.nullish().catch(null).transform((v) => v ?? null),
});
export type AnalysisData = z.infer<typeof AnalysisDataSchema>;

export const RECOMMENDATIONS = ["Stærkt køb", "Køb", "Afvent", "Hold", "Reducér", "Sælg"] as const;
const text = z.string().max(3000).catch("");
const Area = z.object({ score: z.number().catch(50).transform((v) => Math.max(0, Math.min(100, Math.round(v)))), data: z.enum(["god", "begrænset", "mangler"]).catch("begrænset"), text });
const AiRule = z.object({ conds: z.unknown(), mode: z.unknown(), n: z.unknown(), tf: z.unknown() }).passthrough();
const pri = z.enum(["hoej", "normal", "lav"]).catch("normal");
/** AI-forslag til alarmer – ugyldige regler sorteres fra (samme validering som serverens alarmmotor). */
const AiAlert = AiRule.extend({ title: z.string().max(120).catch(""), priority: pri, repeat: z.boolean().catch(false), reason: z.string().max(600).catch(""),
  purpose: z.string().max(120).catch(""), caveat: z.string().max(400).catch(""), expiresDays: z.number().int().catch(0) })
  .transform((a) => { const rule = cleanAiRule(a); return rule ? { title: a.title, priority: a.priority, repeat: a.repeat, reason: a.reason, purpose: a.purpose, caveat: a.caveat, expiresDays: Math.max(0, Math.min(365, a.expiresDays)), rule } : null; });
const AiChange = AiRule.extend({ alertId: z.string().max(40), action: z.enum(["behold", "juster", "fjern", "prioritet"]), priority: pri, reason: z.string().max(600).catch("") })
  .transform((c) => ({ alertId: c.alertId, action: c.action, priority: c.priority, reason: c.reason, rule: c.action === "juster" ? cleanAiRule(c) : null }))
  .transform((c) => (c.action === "juster" && !c.rule ? null : c));
const list = <T,>(s: z.ZodType<T | null, z.ZodTypeDef, unknown>, max: number) => z.array(z.unknown()).catch([]).transform((xs) => xs.flatMap((x) => { const p = s.safeParse(x); return p.success && p.data ? [p.data] : []; }).slice(0, max));
export type AiAlertSuggestion = NonNullable<z.infer<typeof AiAlert>>;
export type AiAlertChange = NonNullable<z.infer<typeof AiChange>>;

const Scenario = z.object({ low: n.catch(0), high: n.catch(0), prob: z.number().catch(0).transform((v) => Math.max(0, Math.min(100, Math.round(v)))), text: z.string().max(800).catch("") });
export type StockScenario = z.infer<typeof Scenario>;

export const AiStockSchema = z.object({
  recommendation: z.enum(RECOMMENDATIONS), summary: text,
  areas: z.object({ regnskab: Area, nyheder: Area, marked: Area, vaerdi: Area }),
  technical: text, fundamental: text, shortTerm: text, longTerm: text,
  risks: z.array(z.string().max(600)).max(6).catch([]),
  buyZone: z.object({ low: n.catch(0), high: n.catch(0), text }).catch({ low: 0, high: 0, text: "" }),
  confidence: z.object({ score: z.number().catch(5).transform((v) => Math.max(1, Math.min(10, Math.round(v)))), text }),
  news: z.array(z.object({ title: z.string().max(300), impact: z.enum(["positiv", "negativ", "neutral"]).catch("neutral"), horizon: z.enum(["kort", "lang"]).catch("kort"), kind: z.enum(["fakta", "forventning", "spekulation"]).catch("fakta") })).max(12).catch([]),
  missing: z.array(z.string().max(300)).max(10).catch([]),
  /** Om virksomheden: hvad den laver, styrker, USP'er og konkurrenter (AI'ens generelle viden). Mangler i ældre analyser. */
  company: z.object({
    about: z.string().max(1200).catch(""), strengths: z.array(z.string().max(300)).max(6).catch([]),
    usp: z.array(z.string().max(300)).max(6).catch([]), competitors: z.array(z.string().max(80)).max(8).catch([]),
  }).nullish().catch(null).transform((v) => (v && (v.about || v.usp.length || v.strengths.length) ? v : null)),
  /** Investeringscase, scenarier om 12 mdr., katalysatorer og hvad der ville ændre vurderingen. Mangler i ældre analyser. */
  thesis: z.string().max(1500).optional().catch("").transform((v) => v ?? ""),
  scenarios: z.object({ bear: Scenario, base: Scenario, bull: Scenario }).nullish().catch(null)
    .transform((v) => (v && [v.bear, v.base, v.bull].some((x) => x.low > 0 && x.high > 0) ? v : null)),
  catalysts: z.array(z.string().max(300)).max(6).optional().catch([]).transform((v) => v ?? []),
  changeMind: z.array(z.string().max(300)).max(6).optional().catch([]).transform((v) => v ?? []),
  alerts: list(AiAlert, 6).optional().transform((v) => v ?? []),
  alertChanges: list(AiChange, 20).optional().transform((v) => v ?? []),
});
export type AiStock = z.infer<typeof AiStockSchema>;
/** En gemt analyse (på enheden), så aktier kan sammenlignes. */
export const SavedAnalysisSchema = z.object({
  symbol: z.string().max(20), name: z.string().max(80), currency: z.string().max(10).catch(""), date: z.string().max(10), price: n,
  technical: z.number().min(0).max(100), ai: AiStockSchema,
  /** Alarmforslag/ændringer brugeren har aktiveret, godkendt eller fravalgt (nøgle = forslagets titel/alarm-id). */
  handled: z.array(z.string().max(160)).max(60).catch([]).optional().transform((v) => v ?? []),
});
export type SavedAnalysis = z.infer<typeof SavedAnalysisSchema>;
