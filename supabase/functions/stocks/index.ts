// Aktiekurser til "Aktier – hold øje med" (Samfundsøkonomi). Kun indloggede brugere. Henter fra Yahoo Finance
// (åbne kursdata, ingen nøgle) – kun symboler og søgeord sendes videre, aldrig personlige data.
import { cors, json, userFromRequest } from "../_shared/common.ts";
import { SYMBOL_RE, chartUrl, parseChart, parseSearch, searchUrl, type Chart } from "../_shared/yahoo.ts";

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
