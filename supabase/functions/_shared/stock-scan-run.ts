// Natlig scanning (sync {action:"stockscan"}, cron hvert 5. min. 22–23 UTC hverdage, migration 026).
// Hver kørsel tager op til BATCH aktier, der ikke er opdateret i dag, så arbejdet deles over flere korte kørsler.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { mergeHistory, needsFull, scanSummary, scanUniverse, type Hist } from "./stock-scan.ts";
import { chartUrl, parseChart } from "./yahoo.ts";

const BATCH = 120;
const HEADERS = { "User-Agent": "Mozilla/5.0 (budget-app)", Accept: "application/json" };
const get = async (url: string) => { const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`Yahoo ${r.status}`); return r.json(); };

export async function runStockScan(db: SupabaseClient, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const { data, error } = await db.from("stock_scan").select("symbol, updated_at");
  if (error) return { skipped: "stock_scan mangler (kør opdater.html – migration 026)" };
  const have = new Map((data ?? []).map((r: { symbol: string; updated_at: string }) => [r.symbol, r.updated_at]));
  const universe = scanUniverse(), due = universe.filter((u) => (have.get(u.symbol) ?? "").slice(0, 10) < today);
  const work = due.slice(0, BATCH), rows: Record<string, unknown>[] = [];
  // Kun historikken for de aktier, denne kørsel arbejder på
  const hists = new Map<string, Hist | null>();
  if (work.length) {
    const h = await db.from("stock_scan").select("symbol, hist").in("symbol", work.map((w) => w.symbol));
    for (const r of (h.data ?? []) as { symbol: string; hist: Hist | null }[]) hists.set(r.symbol, r.hist);
  }
  let full = 0, failed = 0;
  for (let i = 0; i < work.length; i += 8) {
    await Promise.all(work.slice(i, i + 8).map(async ({ symbol, region }) => {
      const old = hists.get(symbol) ?? null, whole = needsFull(old, today);
      try {
        const ch = parseChart(await get(chartUrl(symbol, whole ? "2y" : "1mo")), now.getTime());
        if (!ch) throw new Error("ingen data");
        // Igangværende handelsdag tælles ikke med – kun afsluttede dage
        const fresh = ch.live ? { d: ch.d.slice(0, -1), c: ch.c.slice(0, -1), v: ch.v?.slice(0, -1) } : ch;
        const hist = mergeHistory(whole ? null : old, fresh);
        if (hist.c.length < 60) throw new Error("for kort historik");
        if (whole) full++;
        rows.push({ symbol, region, name: ch.name, currency: ch.currency, exchange: ch.exchange, hist, ...scanSummary(hist, ch.price), updated_at: now.toISOString() });
      } catch {
        failed++;
        rows.push({ symbol, region, updated_at: now.toISOString(), ...(old ? {} : { hist: null }) });   // prøv igen i morgen
      }
    }));
  }
  if (rows.length) {
    // Fejlede rækker uden data skal ikke overskrive gemte tal: opdatér dem hver for sig
    const ok = rows.filter((r) => "score" in r), bad = rows.filter((r) => !("score" in r));
    if (ok.length) { const r = await db.from("stock_scan").upsert(ok); if (r.error) return { error: r.error.message }; }
    for (const b of bad) {
      if (have.has(b.symbol as string)) await db.from("stock_scan").update({ updated_at: b.updated_at }).eq("symbol", b.symbol);
      else await db.from("stock_scan").insert(b);
    }
  }
  // Aktier, der ikke længere er i listerne, fjernes
  const keep = new Set(universe.map((u) => u.symbol)), gone = [...have.keys()].filter((s) => !keep.has(s));
  if (gone.length) await db.from("stock_scan").delete().in("symbol", gone);
  return { done: work.length, full, failed, remaining: due.length - work.length, universe: universe.length };
}
