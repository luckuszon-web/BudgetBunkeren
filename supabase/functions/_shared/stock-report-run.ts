// Ugentlig AI-rapport for ejede aktier – serverens kørsel (sync {action:"stockreport"}, cron lørdag morgen, migration 027).
// Kun rækker med status "ejer" og report_muted = false. Ét billigt AI-kald pr. bruger med offentlige data;
// rapporten gemmes på stock_watch.report, og er noget "kritisk", får brugeren én push-besked (kan slås fra under Aktiealarmer).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { pushToUser, vapidKeys } from "./notify.ts";
import { chartUrl, newsUrl, parseChart, parseNews, type Chart, type NewsItem } from "./yahoo.ts";
import { dkToday } from "./digest.ts";
import { parseReports, REPORT_PROMPT, reportInput, reportMessage, type ReportInput } from "./stock-report.ts";
import type { Signal } from "./stock-alerts.ts";

const APP = "https://luckuszon-web.github.io/BudgetBunkeren/ny/";
const HEADERS = { "User-Agent": "Mozilla/5.0 (budget-app)", Accept: "application/json" };
const get = async (url: string) => { const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`Yahoo ${r.status}`); return r.json(); };

async function askAi(inputs: ReportInput[]): Promise<string> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key || !inputs.length) return "";
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5-5", max_tokens: 4000, messages: [{ role: "user", content: `${REPORT_PROMPT}\n\n${JSON.stringify(inputs)}` }] }),
    });
    if (!res.ok) return "";
    return ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
  } catch (e) { console.warn("Ugentlig rapport fejlede", e); return ""; }
}

type Row = { user_id: string; symbol: string; name: string; currency: string; signal: Signal | null };

export async function runStockReport(db: SupabaseClient, now = new Date()) {
  const [w, ps] = await Promise.all([
    db.from("stock_watch").select("user_id, symbol, name, currency, signal").eq("status", "ejer").eq("report_muted", false),
    db.from("push_state").select("user_id, prefs"),
  ]);
  if (w.error) return { skipped: "databaseopdatering 027 mangler" };
  const rows = (w.data ?? []) as Row[], today = dkToday(now);
  if (!rows.length) return { ok: true, stocks: 0 };
  const wantsPush = new Map(((ps.data ?? []) as { user_id: string; prefs: { stocks?: boolean } | null }[]).map((p) => [p.user_id, p.prefs?.stocks !== false]));

  // Kurser og nyheder én gang pr. aktie (afsluttede dage)
  const symbols = [...new Set(rows.map((r) => r.symbol))], names = new Map(rows.map((r) => [r.symbol, r.name]));
  const charts = new Map<string, Chart>(), news = new Map<string, NewsItem[]>();
  for (let i = 0; i < symbols.length; i += 6) {
    await Promise.all(symbols.slice(i, i + 6).map(async (s) => {
      try { const c = parseChart(await get(chartUrl(s)), now.getTime()); if (c) charts.set(s, c.live ? { ...c, d: c.d.slice(0, -1), c: c.c.slice(0, -1) } : c); } catch { /* springes over */ }
      try { news.set(s, parseNews(await get(newsUrl(names.get(s) || s)), s)); } catch { /* springes over */ }
    }));
  }

  const out = { stocks: 0, saved: 0, critical: 0, sent: 0 };
  for (const uid of new Set(rows.map((r) => r.user_id))) {
    const mine = rows.filter((r) => r.user_id === uid).slice(0, 40);
    const inputs = mine.map((r) => {
      const ch = charts.get(r.symbol), judged = new Map((r.signal?.news ?? []).map((n) => [n.title, n.impact]));
      const items = (news.get(r.symbol) ?? []).map((n) => ({ date: n.date, title: n.title, impact: judged.get(n.title) }));
      for (const n of r.signal?.news ?? []) if (n.important && !items.some((x) => x.title === n.title)) items.push({ date: n.date, title: n.title, impact: n.impact });
      items.sort((a, b) => b.date.localeCompare(a.date));
      return reportInput(r.symbol, r.name || ch?.name || r.symbol, r.currency || ch?.currency || "", ch ?? null, items, r.signal?.quarter ? `Seneste kvartal til ${r.signal.quarter}` : undefined);
    });
    out.stocks += inputs.length;
    const reports = parseReports(await askAi(inputs), mine.map((r) => r.symbol), today);
    for (const [sym, rep] of reports) { const { error } = await db.from("stock_watch").update({ report: rep }).eq("user_id", uid).eq("symbol", sym); if (!error) out.saved++; }
    const msg = reportMessage([...reports].map(([sym, report]) => ({ name: mine.find((r) => r.symbol === sym)?.name || sym, report })));
    if (msg) {
      out.critical++;
      if (wantsPush.get(uid) !== false && vapidKeys()) out.sent += await pushToUser(db, uid, [{ ...msg, tag: `stock-report-${today}`, url: `${APP}#/aktier/watchlist` }]);
    }
  }
  return { ok: true, ...out };
}
