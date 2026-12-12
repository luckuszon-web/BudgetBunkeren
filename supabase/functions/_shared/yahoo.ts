// Kursdata fra Yahoo Finance (uofficielt, åbent endpoint – ingen nøgle). Rene funktioner, testet i app/src/__tests__/yahoo.test.ts.
export const SYMBOL_RE = /^[A-Za-z0-9.\-^=]{1,20}$/;
export const chartUrl = (s: string) => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=2y&interval=1d`;
export const searchUrl = (q: string) => `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0`;

export interface Chart { symbol: string; name: string; currency: string; exchange: string; price: number; d: string[]; c: number[] }

const round = (v: number) => (Math.abs(v) >= 10 ? Math.round(v * 100) / 100 : Math.round(v * 10000) / 10000);

/** Yahoo-svar → datoer (børsens lokale dato) og lukkekurser; dage uden kurs springes over. */
export function parseChart(raw: unknown): Chart | null {
  const r = (raw as { chart?: { result?: unknown[] } })?.chart?.result?.[0] as {
    meta?: Record<string, unknown>; timestamp?: number[]; indicators?: { quote?: { close?: (number | null)[] }[] };
  } | undefined;
  if (!r?.meta || !Array.isArray(r.timestamp)) return null;
  const m = r.meta, off = Number(m.gmtoffset ?? 0), closes = r.indicators?.quote?.[0]?.close ?? [];
  const d: string[] = [], c: number[] = [];
  r.timestamp.forEach((t, i) => {
    const v = closes[i];
    if (typeof v !== "number" || !Number.isFinite(v)) return;
    const day = new Date((t + off) * 1000).toISOString().slice(0, 10);
    if (d[d.length - 1] === day) { c[c.length - 1] = round(v); return; }
    d.push(day); c.push(round(v));
  });
  if (!c.length) return null;
  const price = typeof m.regularMarketPrice === "number" ? round(m.regularMarketPrice) : c[c.length - 1]!;
  return {
    symbol: String(m.symbol ?? ""), name: String(m.longName ?? m.shortName ?? m.symbol ?? "").trim().slice(0, 80),
    currency: String(m.currency ?? ""), exchange: String(m.fullExchangeName ?? m.exchangeName ?? ""), price, d, c,
  };
}

export interface SearchHit { symbol: string; name: string; exchange: string; type: string }
/** Søgeresultater: kun aktier, ETF'er og fonde. */
export function parseSearch(raw: unknown): SearchHit[] {
  const quotes = (raw as { quotes?: Record<string, unknown>[] })?.quotes ?? [];
  return quotes.filter((q) => ["EQUITY", "ETF", "MUTUALFUND", "INDEX"].includes(String(q.quoteType)) && SYMBOL_RE.test(String(q.symbol ?? "")))
    .map((q) => ({ symbol: String(q.symbol), name: String(q.longname ?? q.shortname ?? q.symbol).trim().slice(0, 80), exchange: String(q.exchDisp ?? q.exchange ?? ""), type: String(q.quoteType) }));
}
