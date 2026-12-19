// Smart Watchlist – serverens kørsel (sync {action:"stocks"}, cron 17:45 og 22:15 UTC hverdage, migration 025).
// Henter kurser én gang pr. aktie på tværs af brugere, tjekker alle aktive alarmer (stock-alerts.ts), følger teknisk score/trend,
// nye væsentlige nyheder og nye kvartalsregnskaber – og sender én samlet push-besked pr. aktie. Virker uden AI
// (AI bruges kun til at vurdere nye nyhedsoverskrifter; svarer den ikke, springes nyhedsvurderingen over).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { pushToUser, vapidKeys } from "./notify.ts";
import { technicalAnalysis } from "./indicators.ts";
import { analysisChange, evaluateRule, validRule, type AlertState, type NewsSignal, type Signal } from "./stock-alerts.ts";
import { chartUrl, fundamentalsUrl, newsUrl, parseChart, parseFundamentals, parseNews, type Chart, type NewsItem } from "./yahoo.ts";
import { dkToday } from "./digest.ts";

const APP = "https://luckuszon-web.github.io/BudgetBunkeren/ny/";
const HEADERS = { "User-Agent": "Mozilla/5.0 (budget-app)", Accept: "application/json" };
const get = async (url: string) => { const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`Yahoo ${r.status}`); return r.json(); };
const fmt = (v: number) => v.toLocaleString("da-DK", { maximumFractionDigits: v >= 1000 ? 0 : 2, minimumFractionDigits: v >= 1000 ? 0 : 2 });
const newsKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9æøå ]/g, "").replace(/\s+/g, " ").slice(0, 70);

/** AI vurderer nye overskrifter (ét samlet kald, billig model). Fejler den, returneres intet – resten af kørslen fortsætter. */
async function classifyNews(items: { symbol: string; name: string; title: string }[]): Promise<Map<string, { impact: NewsSignal["impact"]; important: boolean }>> {
  const key = Deno.env.get("ANTHROPIC_API_KEY"), out = new Map<string, { impact: NewsSignal["impact"]; important: boolean }>();
  if (!key || !items.length) return out;
  const prompt = `Du vurderer nyhedsoverskrifter for aktier. For hver: er den positiv, negativ eller neutral for aktien, og er den VÆSENTLIG ` +
    `(regnskab, ændret guidance, store ordrer/kontrakter, opkøb/fusion, ledelsesskifte, retssag/regulering, større strategiskift)? ` +
    `Markedsoversigter, kursmål-artikler og "bør du købe"-artikler er ikke væsentlige. Svar KUN med JSON {"<nr>": ["positiv|negativ|neutral", true|false]}.\n\n` +
    JSON.stringify(items.map((x, i) => ({ nr: i, aktie: x.name || x.symbol, overskrift: x.title })));
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5-5", max_tokens: 4000, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) return out;
    const text = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
    const m = text.match(/\{[\s\S]*\}/), parsed = m ? JSON.parse(m[0]) as Record<string, [string, boolean]> : {};
    items.forEach((x, i) => { const v = parsed[String(i)]; if (Array.isArray(v) && ["positiv", "negativ", "neutral"].includes(v[0])) out.set(`${x.symbol}|${newsKey(x.title)}`, { impact: v[0] as NewsSignal["impact"], important: v[1] === true }); });
  } catch (e) { console.warn("Nyhedsvurdering fejlede", e); }
  return out;
}

type Watch = { user_id: string; symbol: string; name: string; currency: string; signal: Signal | null; active: boolean };
type Alert = { id: number; user_id: string; symbol: string; title: string; rule: unknown; repeat: boolean; active: boolean; priority: string; reason: string; expires_at: string | null; last_state: AlertState | null };

export async function runStockWatch(db: SupabaseClient, now = new Date()) {
  const [w, a, ps] = await Promise.all([
    db.from("stock_watch").select("user_id, symbol, name, currency, signal, active").eq("active", true),
    db.from("stock_alerts").select("id, user_id, symbol, title, rule, repeat, active, priority, reason, expires_at, last_state").eq("active", true),
    db.from("push_state").select("user_id, prefs"),
  ]);
  if (w.error || a.error) return { skipped: "databaseopdatering 025 mangler" };
  const watch = (w.data ?? []) as Watch[], alerts = (a.data ?? []) as Alert[], today = dkToday(now), at = now.toISOString();
  const wantsPush = new Map(((ps.data ?? []) as { user_id: string; prefs: { stocks?: boolean } | null }[]).map((p) => [p.user_id, p.prefs?.stocks !== false]));
  const symbols = [...new Set([...watch.map((x) => x.symbol), ...alerts.map((x) => x.symbol)])];
  if (!symbols.length) return { ok: true, symbols: 0 };

  // 1) Kurser (højst 8 ad gangen), kun afsluttede dage
  const charts = new Map<string, Chart>();
  for (let i = 0; i < symbols.length; i += 8) {
    const part = await Promise.all(symbols.slice(i, i + 8).map(async (s) => { try { return parseChart(await get(chartUrl(s)), now.getTime()); } catch { return null; } }));
    for (const c of part) if (c) charts.set(c.symbol, c.live ? { ...c, d: c.d.slice(0, -1), c: c.c.slice(0, -1) } : c);
  }
  // 2) Nyheder og regnskab for aktier på watchlisten (én gang pr. aktie)
  const watched = [...new Set(watch.map((x) => x.symbol))], names = new Map(watch.map((x) => [x.symbol, x.name]));
  const news = new Map<string, NewsItem[]>(), quarter = new Map<string, { date: string; text: string }>();
  for (let i = 0; i < watched.length; i += 6) {
    await Promise.all(watched.slice(i, i + 6).map(async (s) => {
      try { news.set(s, parseNews(await get(newsUrl(names.get(s) || s)), s)); } catch { /* springes over */ }
      try {
        const f = parseFundamentals(await get(fundamentalsUrl(s))), q = f.quarterly, last = q[q.length - 1], yAgo = q.length >= 5 ? q[q.length - 5] : null;
        if (last) {
          const pct = (a?: number, b?: number) => (a == null || !b ? null : Math.round((a / b - 1) * 100));
          const r = pct(last.values.revenue, yAgo?.values.revenue), n = yAgo?.values.netIncome && yAgo.values.netIncome > 0 ? pct(last.values.netIncome, yAgo.values.netIncome) : null;
          quarter.set(s, { date: last.date, text: `Nyt regnskab (kvartal til ${last.date})${r != null ? ` · omsætning ${r >= 0 ? "+" : ""}${r} %` : ""}${n != null ? ` · resultat ${n >= 0 ? "+" : ""}${n} %` : ""} mod året før` });
        }
      } catch { /* springes over */ }
    }));
  }
  const fresh: { symbol: string; name: string; title: string }[] = [];
  for (const [s, list] of news) { const seen = new Set(watch.filter((x) => x.symbol === s).flatMap((x) => x.signal?.newsSeen ?? [])); for (const n of list) if (!seen.has(newsKey(n.title))) fresh.push({ symbol: s, name: names.get(s) ?? s, title: n.title }); }
  const verdict = await classifyNews(fresh.slice(0, 60));

  // 3) Pr. bruger og aktie: alarmer + ændringer → én besked
  const report = { alerts: 0, fired: 0, sent: 0, stale: 0 };
  const users = new Set([...watch.map((x) => x.user_id), ...alerts.map((x) => x.user_id)]);
  for (const uid of users) {
    const msgs: { title: string; body: string; tag: string; url: string }[] = [];
    for (const sym of new Set([...watch.filter((x) => x.user_id === uid).map((x) => x.symbol), ...alerts.filter((x) => x.user_id === uid).map((x) => x.symbol)])) {
      const ch = charts.get(sym), row = watch.find((x) => x.user_id === uid && x.symbol === sym), name = row?.name || ch?.name || sym, cur = ch?.currency ?? row?.currency ?? "";
      const lines: string[] = [], why: string[] = [];
      const sig: Signal = { ...(row?.signal ?? {}) };
      // Nyheder: nye overskrifter (dubletter fjernet), væsentlige gemmes som signaler
      if (row) {
        const list = news.get(sym) ?? [], seen = new Set(sig.newsSeen ?? []), firstRun = !sig.newsSeen;
        const added: NewsSignal[] = [];
        for (const n of list) {
          const k = newsKey(n.title); if (seen.has(k)) continue; seen.add(k);
          const v = verdict.get(`${sym}|${k}`);
          if (v) added.push({ date: n.date, impact: v.impact, important: v.important, title: n.title });
        }
        sig.newsSeen = [...seen].slice(-80);
        sig.news = [...added, ...(sig.news ?? [])].slice(0, 15);
        const big = added.filter((n) => n.important && n.impact !== "neutral");
        if (!firstRun && big.length) { lines.push(...big.slice(0, 2).map((n) => `${n.impact === "negativ" ? "Negativ" : "Positiv"} nyhed: ${n.title}`)); why.push("væsentlig nyhed"); }
        const q = quarter.get(sym);
        if (q && sig.quarter && q.date > sig.quarter) { lines.push(q.text); why.push("nyt regnskab"); }
        if (q) sig.quarter = q.date > (sig.quarter ?? "") ? q.date : sig.quarter;
      }
      if (ch && ch.c.length > 30) {
        const lastBar = ch.d[ch.d.length - 1]!, t = technicalAnalysis({ c: ch.c, d: ch.d, price: ch.c[ch.c.length - 1]! });
        const items = Object.fromEntries(t.items.map((x) => [x.id, x.points]));
        if (row && sig.bar !== lastBar) {
          const change = analysisChange(sig, { score: t.score, trend: t.trend, items });
          if (change) { lines.push(change); why.push("analysen har ændret sig"); sig.notifiedScore = t.score; }
          if (sig.notifiedScore == null) sig.notifiedScore = t.score;
          Object.assign(sig, { bar: lastBar, score: t.score, trend: t.trend, items });
        }
        // Alarmer
        for (const al of alerts.filter((x) => x.user_id === uid && x.symbol === sym)) {
          report.alerts++;
          if (al.expires_at && al.expires_at < today) { await db.from("stock_alerts").update({ active: false }).eq("id", al.id); continue; }
          const rule = validRule(al.rule); if (!rule) continue;
          const res = evaluateRule(rule, { d: ch.d, c: ch.c, today, news: sig.news ?? [], currency: cur }, al.last_state);
          if (res.stale) { report.stale++; continue; }
          if (res.state === al.last_state) continue;
          const upd: Record<string, unknown> = { last_state: { ...res.state, checkedAt: at, source: "Yahoo Finance" } };
          if (res.fire) {
            report.fired++; upd.last_fired_at = at; if (!al.repeat) upd.active = false;
            lines.push(`${al.priority === "hoej" ? "❗ " : ""}${al.title || "Alarm"}: ${res.lines.join(", ")}`);
            if (al.reason) why.push(al.reason);
          }
          await db.from("stock_alerts").update(upd).eq("id", al.id);
        }
        if (lines.length) lines.push(`Kurs ${fmt(ch.c[ch.c.length - 1]!)} ${cur} (${lastBar})`);
      }
      if (row) { sig.checkedAt = at; sig.source = "Yahoo Finance"; await db.from("stock_watch").update({ signal: sig }).eq("user_id", uid).eq("symbol", sym); }
      if (lines.length) msgs.push({ title: `${name} – ${why[0] ?? "alarm"}`, body: lines.join("\n") + (why.length > 1 ? `\nRelevant: ${[...new Set(why.slice(1))].join(", ")}` : ""), tag: `stock-${sym}-${today}`, url: `${APP}#/aktier/analyse?s=${encodeURIComponent(sym)}` });
    }
    if (msgs.length && wantsPush.get(uid) !== false && vapidKeys()) report.sent += await pushToUser(db, uid, msgs);
  }
  return { ok: true, symbols: symbols.length, ...report };
}
