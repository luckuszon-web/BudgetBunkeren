/** Zod-skemaer til "Fuld analyse" af en aktie (regnskab, nyheder og AI-vurdering). */
import { z } from "zod";

const n = z.number().finite();
const FIELDS = ["revenue", "netIncome", "ebit", "ebitda", "opCashFlow", "fcf", "debt", "cash", "currentAssets", "currentLiabilities", "equity", "shares"] as const;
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
export const AnalysisDataSchema = z.object({
  fundamentals: FundamentalsSchema.nullable().catch(null), news: z.array(z.unknown()).catch([]).transform((a) => a.flatMap((x) => { const p = NewsSchema.safeParse(x); return p.success ? [p.data] : []; }).slice(0, 8)),
  fx: n.positive().nullable().catch(null),
});
export type AnalysisData = z.infer<typeof AnalysisDataSchema>;

export const RECOMMENDATIONS = ["Stærkt køb", "Køb", "Afvent", "Hold", "Reducér", "Sælg"] as const;
const text = z.string().max(3000).catch("");
const Area = z.object({ score: z.number().catch(50).transform((v) => Math.max(0, Math.min(100, Math.round(v)))), data: z.enum(["god", "begrænset", "mangler"]).catch("begrænset"), text });
export const AiStockSchema = z.object({
  recommendation: z.enum(RECOMMENDATIONS), summary: text,
  areas: z.object({ regnskab: Area, nyheder: Area, marked: Area, vaerdi: Area }),
  technical: text, fundamental: text, shortTerm: text, longTerm: text,
  risks: z.array(z.string().max(600)).max(6).catch([]),
  buyZone: z.object({ low: n.catch(0), high: n.catch(0), text }).catch({ low: 0, high: 0, text: "" }),
  confidence: z.object({ score: z.number().catch(5).transform((v) => Math.max(1, Math.min(10, Math.round(v)))), text }),
  news: z.array(z.object({ title: z.string().max(300), impact: z.enum(["positiv", "negativ", "neutral"]).catch("neutral"), horizon: z.enum(["kort", "lang"]).catch("kort"), kind: z.enum(["fakta", "forventning", "spekulation"]).catch("fakta") })).max(12).catch([]),
  missing: z.array(z.string().max(300)).max(10).catch([]),
});
export type AiStock = z.infer<typeof AiStockSchema>;
/** En gemt analyse (på enheden), så aktier kan sammenlignes. */
export const SavedAnalysisSchema = z.object({
  symbol: z.string().max(20), name: z.string().max(80), currency: z.string().max(10).catch(""), date: z.string().max(10), price: n,
  technical: z.number().min(0).max(100), ai: AiStockSchema,
});
export type SavedAnalysis = z.infer<typeof SavedAnalysisSchema>;
