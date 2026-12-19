// Kursdata fra Yahoo Finance (uofficielt, åbent endpoint – ingen nøgle). Rene funktioner, testet i app/src/__tests__/yahoo.test.ts.
export const SYMBOL_RE = /^[A-Za-z0-9.\-^=]{1,20}$/;
/** Kryptovaluta (Yahoo: "BTC-USD", "SUI20947-USD") – ingen regnskab, handles døgnet rundt. */
export const isCrypto = (s: string) => /^[A-Z0-9]{2,15}-(USD|EUR)$/.test(s);
export const chartUrl = (s: string, range = "2y") => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=${range}&interval=1d`;
export const searchUrl = (q: string) => `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0`;

export interface Chart { symbol: string; name: string; currency: string; exchange: string; price: number; d: string[]; c: number[]; /** Volumen pr. dag (0 = ukendt). */ v?: number[]; /** Børsen er åben – seneste dag er ikke afsluttet. */ live?: boolean }

/** 2 decimaler over 10, 4 under – og 5 betydende cifre under 0,01 (billig kryptovaluta som SHIB). */
const round = (v: number) => (Math.abs(v) >= 10 ? Math.round(v * 100) / 100 : Math.abs(v) >= 0.01 ? Math.round(v * 10000) / 10000 : Number(v.toPrecision(5)));

/** Yahoo-svar → datoer (børsens lokale dato) og lukkekurser; dage uden kurs springes over. */
export function parseChart(raw: unknown, now = Date.now()): Chart | null {
  const r = (raw as { chart?: { result?: unknown[] } })?.chart?.result?.[0] as {
    meta?: Record<string, unknown>; timestamp?: number[]; indicators?: { quote?: { close?: (number | null)[]; volume?: (number | null)[] }[] };
  } | undefined;
  if (!r?.meta || !Array.isArray(r.timestamp)) return null;
  const m = r.meta, off = Number(m.gmtoffset ?? 0), closes = r.indicators?.quote?.[0]?.close ?? [], vols = r.indicators?.quote?.[0]?.volume ?? [];
  const d: string[] = [], c: number[] = [], vs: number[] = [];
  r.timestamp.forEach((t, i) => {
    const v = closes[i];
    if (typeof v !== "number" || !Number.isFinite(v)) return;
    const day = new Date((t + off) * 1000).toISOString().slice(0, 10), vol = typeof vols[i] === "number" && Number.isFinite(vols[i]) ? Math.round(vols[i]!) : 0;
    if (d[d.length - 1] === day) { c[c.length - 1] = round(v); vs[vs.length - 1] = vol || vs[vs.length - 1]!; return; }
    d.push(day); c.push(round(v)); vs.push(vol);
  });
  if (!c.length) return null;
  const price = typeof m.regularMarketPrice === "number" ? round(m.regularMarketPrice) : c[c.length - 1]!;
  const reg = (m.currentTradingPeriod as { regular?: { start?: number; end?: number } } | undefined)?.regular;
  const live = !!reg?.start && !!reg.end && now >= reg.start * 1000 && now < reg.end * 1000 && d[d.length - 1] === new Date((reg.start + off) * 1000).toISOString().slice(0, 10);
  return {
    ...(live ? { live: true } : {}),
    symbol: String(m.symbol ?? ""), name: cleanName(String(m.longName ?? m.shortName ?? m.symbol ?? ""), String(m.symbol ?? "")),
    currency: String(m.currency ?? ""), exchange: isCrypto(String(m.symbol ?? "")) ? "Krypto" : String(m.fullExchangeName ?? m.exchangeName ?? ""), price, d, c,
    ...(vs.some((x) => x > 0) ? { v: vs } : {}),
  };
}

/** "Bitcoin USD" → "Bitcoin" for kryptovaluta. */
const cleanName = (n: string, sym: string) => (isCrypto(sym) ? n.replace(/\s+(USD|EUR)$/, "") : n).trim().slice(0, 80);

export interface SearchHit { symbol: string; name: string; exchange: string; type: string }
/** Søgeresultater: aktier, ETF'er, fonde, indeks og kryptovaluta (kun i USD/EUR – ikke fx SOL-CAD). */
export function parseSearch(raw: unknown): SearchHit[] {
  const quotes = (raw as { quotes?: Record<string, unknown>[] })?.quotes ?? [];
  const ok = (q: Record<string, unknown>) => q.quoteType === "CRYPTOCURRENCY" ? isCrypto(String(q.symbol ?? "")) : ["EQUITY", "ETF", "MUTUALFUND", "INDEX"].includes(String(q.quoteType));
  return quotes.filter((q) => ok(q) && SYMBOL_RE.test(String(q.symbol ?? "")))
    .map((q) => {
      const sym = String(q.symbol), crypto = q.quoteType === "CRYPTOCURRENCY";
      return { symbol: sym, name: cleanName(String(q.longname ?? q.shortname ?? q.symbol), sym), exchange: crypto ? "Krypto" : String(q.exchDisp ?? q.exchange ?? ""), type: String(q.quoteType) };
    });
}

// ---------- Til "Fuld analyse": regnskabstal (åben tidsserie) og nyheder ----------
/** Felter fra Yahoos regnskabs-tidsserie (åben, ingen nøgle). Navn i appen → Yahoo-navn uden "annual"/"quarterly". */
export const FUND_FIELDS = {
  revenue: "OperatingRevenue", netIncome: "NetIncome", ebit: "EBIT", ebitda: "NormalizedEBITDA", opCashFlow: "OperatingCashFlow",
  fcf: "FreeCashFlow", debt: "TotalDebt", cash: "CashAndCashEquivalents", currentAssets: "CurrentAssets",
  currentLiabilities: "CurrentLiabilities", equity: "StockholdersEquity", shares: "OrdinarySharesNumber",
  // Til kvalitet, aktionærafkast og omvendt DCF
  grossProfit: "GrossProfit", rnd: "ResearchAndDevelopment", dividendsPaid: "CashDividendsPaid", buybacks: "RepurchaseOfCapitalStock",
  capex: "CapitalExpenditure", totalAssets: "TotalAssets", interest: "InterestExpense", investedCapital: "InvestedCapital", taxRate: "TaxRateForCalcs", longDebt: "LongTermDebt",
  // Til kontrol af omsætningen (se fixRevenue)
  totalRevenue: "TotalRevenue", costOfRevenue: "CostOfRevenue",
} as const;
export type FundField = keyof typeof FUND_FIELDS;
const QUARTERLY: FundField[] = ["revenue", "netIncome", "ebit", "opCashFlow", "fcf", "grossProfit", "totalRevenue", "costOfRevenue"];
const FUND_TYPES = [
  ...Object.values(FUND_FIELDS).map((f) => "annual" + f), ...QUARTERLY.map((k) => "quarterly" + FUND_FIELDS[k]), "trailingEnterprisesValueEBITDARatio",
];
export const fundamentalsUrl = (s: string) =>
  `https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(s)}?type=${FUND_TYPES.join(",")}&period1=1500000000&period2=${Math.floor(Date.now() / 1000) + 86400}`;
export const newsUrl = (q: string) => `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=0&newsCount=20`;
/** 10 års ugekurser med udbytter – til langsigtet afkast, største fald, historisk værdiansættelse og udbytte. */
export const historyUrl = (s: string) => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=10y&interval=1wk&events=div`;

export interface History { d: string[]; c: number[]; dividends: { date: string; amount: number }[] }
/** Ugekurser (ældste først) + udbytter pr. aktie i kursvalutaen (højst 60, ældste først). */
export function parseHistory(raw: unknown): History | null {
  const ch = parseChart(raw);
  if (!ch) return null;
  const ev = ((raw as { chart?: { result?: { events?: { dividends?: Record<string, { amount?: number; date?: number }> } }[] } })?.chart?.result?.[0]?.events?.dividends) ?? {};
  const dividends = Object.values(ev).filter((x) => Number.isFinite(x?.amount) && Number.isFinite(x?.date) && x.amount! > 0)
    .map((x) => ({ date: new Date(x.date! * 1000).toISOString().slice(0, 10), amount: round(x.amount!) }))
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-60);
  return { d: ch.d, c: ch.c, dividends };
}

export interface FundRow { date: string; values: Partial<Record<FundField, number>> }
export interface Fundamentals { currency: string; annual: FundRow[]; quarterly: FundRow[]; evEbitda: number | null; evEbitdaDate: string }

/** Tidsserien → rækker pr. regnskabsperiode (ældste først). Højst 5 år og 6 kvartaler. */
export function parseFundamentals(raw: unknown): Fundamentals {
  const results = ((raw as { timeseries?: { result?: unknown[] } })?.timeseries?.result ?? []) as Record<string, unknown>[];
  const byName = new Map<string, FundField>(Object.entries(FUND_FIELDS).map(([k, v]) => [v, k as FundField]));
  const annual = new Map<string, FundRow>(), quarterly = new Map<string, FundRow>();
  let currency = "", evEbitda: number | null = null, evEbitdaDate = "";
  for (const r of results) {
    const type = String((r.meta as { type?: string[] })?.type?.[0] ?? "");
    const points = ((r[type] as unknown[]) ?? []).filter(Boolean) as { asOfDate?: string; currencyCode?: string; reportedValue?: { raw?: number } }[];
    if (type === "trailingEnterprisesValueEBITDARatio") {
      const last = points.filter((p) => Number.isFinite(p.reportedValue?.raw)).pop();
      if (last) { evEbitda = Math.round(last.reportedValue!.raw! * 100) / 100; evEbitdaDate = String(last.asOfDate ?? ""); }
      continue;
    }
    const m = /^(annual|quarterly)(.+)$/.exec(type), field = m ? byName.get(m[2]!) : undefined;
    if (!m || !field) continue;
    const target = m[1] === "annual" ? annual : quarterly;
    for (const p of points) {
      const v = p.reportedValue?.raw, date = String(p.asOfDate ?? "");
      if (typeof v !== "number" || !Number.isFinite(v) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      if (field !== "shares" && field !== "taxRate" && p.currencyCode && !currency) currency = p.currencyCode;
      const row = target.get(date) ?? { date, values: {} };
      row.values[field] = v; target.set(date, row);
    }
  }
  const sorted = (m: Map<string, FundRow>, n: number) => [...m.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-n).map(fixRevenue);
  return { currency, annual: sorted(annual, 5), quarterly: sorted(quarterly, 6), evEbitda, evEbitdaDate };
}

/**
 * Yahoos "OperatingRevenue" er af og til forkert (fx Novo Nordisk: over det dobbelte af den rigtige omsætning).
 * Omsætning = TotalRevenue, hvis den findes; ellers bruttoavance + vareforbrug, når OperatingRevenue afviger mere end 15 % fra det.
 */
export function fixRevenue(row: FundRow): FundRow {
  const v = { ...row.values }, { totalRevenue: tr, grossProfit: gp, costOfRevenue: cor } = v;
  const sum = gp != null && cor != null && gp + cor > 0 ? gp + cor : null;
  if (tr != null && tr > 0) v.revenue = tr;
  else if (sum != null && (v.revenue == null || Math.abs(v.revenue / sum - 1) > 0.15)) v.revenue = sum;
  delete v.totalRevenue; delete v.costOfRevenue;
  return { date: row.date, values: v };
}

export interface NewsItem { date: string; publisher: string; title: string; link: string }
/** Nyheder (nyeste først). Dem, der er knyttet til aktien, foretrækkes. */
export function parseNews(raw: unknown, symbol: string): NewsItem[] {
  const all = ((raw as { news?: Record<string, unknown>[] })?.news ?? []).filter((n) => typeof n.title === "string" && Number.isFinite(n.providerPublishTime));
  const related = all.filter((n) => Array.isArray(n.relatedTickers) && (n.relatedTickers as string[]).includes(symbol));
  const seen = new Set<string>();
  return (related.length ? related : all)
    .map((n) => ({ date: new Date(Number(n.providerPublishTime) * 1000).toISOString().slice(0, 10), publisher: String(n.publisher ?? "").slice(0, 60),
      title: String(n.title).trim().slice(0, 200), link: /^https:\/\//.test(String(n.link ?? "")) ? String(n.link).slice(0, 500) : "" }))
    .filter((n) => { const k = n.title.toLowerCase().slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
}
