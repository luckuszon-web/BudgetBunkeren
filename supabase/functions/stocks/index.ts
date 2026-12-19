// Aktiekurser til "Aktier – hold øje med" (Samfundsøkonomi). Kun indloggede brugere. Henter fra Yahoo Finance
// (åbne kursdata, ingen nøgle) – kun symboler og søgeord sendes videre, aldrig personlige data.
import { cors, json, userFromRequest } from "../_shared/common.ts";
import { SYMBOL_RE, chartUrl, isCrypto, fundamentalsUrl, historyUrl, newsUrl, parseHistory, parseChart, parseFundamentals, parseNews, parseSearch, searchUrl, type Chart } from "../_shared/yahoo.ts";

const SCREENERS = ["undervalued_large_caps", "undervalued_growth_stocks", "growth_technology_stocks", "most_actives", "day_gainers", "aggressive_small_caps"];
const HEADERS = { "User-Agent": "Mozilla/5.0 (budget-app)", Accept: "application/json" };
const get = async (url: string) => {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Yahoo svarede ${res.status}`);
  return res.json();
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!(await userFromRequest(req))) return json({ error: "Log ind igen." }, 401);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "search") {
      const q = String(body.q ?? "").trim().slice(0, 40);
      if (q.length < 2) return json({ hits: [] });
      return json({ hits: parseSearch(await get(searchUrl(q))) });
    }
    // Screener: Yahoos færdige lister (kun amerikanske aktier) → symboler. Kun kendte lister.
    if (body.action === "screener") {
      const id = String(body.id ?? "");
      if (!SCREENERS.includes(id)) return json({ error: "Ukendt liste." }, 400);
      const raw = await get(`https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved?scrIds=${id}&count=80`);
      const quotes = ((raw as { finance?: { result?: { quotes?: Record<string, unknown>[] }[] } })?.finance?.result?.[0]?.quotes ?? []);
      return json({ symbols: quotes.filter((q) => q.quoteType === "EQUITY" && SYMBOL_RE.test(String(q.symbol ?? ""))).map((q) => String(q.symbol)).slice(0, 80) });
    }
    // "Fuld analyse": regnskabstal, nyheder, 10 års ugekurser med udbytte og evt. valutakurs (når regnskabet er i en anden valuta end kursen)
    if (body.action === "analysis") {
      const symbol = String(body.symbol ?? ""), name = String(body.name ?? "").trim().slice(0, 60), currency = String(body.currency ?? "").slice(0, 5);
      if (!SYMBOL_RE.test(symbol)) return json({ error: "Ukendt aktie." }, 400);
      const [fund, news, history] = await Promise.all([
        isCrypto(symbol) ? Promise.resolve(null) : get(fundamentalsUrl(symbol)).then(parseFundamentals).catch(() => null), // krypto har intet regnskab
        get(newsUrl(name || symbol)).then((r) => parseNews(r, symbol)).catch(() => []),
        get(historyUrl(symbol)).then(parseHistory).catch(() => null),
      ]);
      let fx: number | null = null;
      const from = fund?.currency ?? "", to = currency === "GBp" ? "GBP" : currency;
      if (from && to && from !== to && /^[A-Z]{3}$/.test(from) && /^[A-Z]{3}$/.test(to)) {
        fx = await get(chartUrl(`${from}${to}=X`)).then((r) => parseChart(r)?.price ?? null).catch(() => null);
      }
      return json({ fundamentals: fund, news, fx, history });
    }
    const symbols = [...new Set((Array.isArray(body.symbols) ? body.symbols : []).map(String).filter((s: string) => SYMBOL_RE.test(s)))].slice(0, 80) as string[];
    const charts: Chart[] = [];
    // Højst 8 ad gangen, så Yahoo ikke afviser os
    for (let i = 0; i < symbols.length; i += 8) {
      const part = await Promise.all(symbols.slice(i, i + 8).map(async (s) => { try { return parseChart(await get(chartUrl(s))); } catch { return null; } }));
      for (const c of part) if (c) charts.push(c);
    }
    return json({ charts });
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 502);
  }
});
