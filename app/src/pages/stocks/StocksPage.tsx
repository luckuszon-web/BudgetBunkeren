import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, ChevronDown, RefreshCw, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFinance } from "@/features/finance-store";
import { useResource, useServices } from "@/features/services-context";
import { STOCK_TERMS } from "@/features/stock-signals";
import { STOCK_GROUPS, STOCK_INDEXES, STOCK_UNIVERSE } from "@/features/stock-universe";
import { listScores, rankByScore } from "@/features/stock-ranking";
import { fmtPct, toneOf, viewOf, watchList, type StockView } from "@/features/stock-view";
import { useStockWatch } from "@/features/stock-watch";
import { markRank } from "@/features/stock-marks";
import { BestBuyCard } from "./BestBuyCard";
import { StockDialog } from "./StockDialog";
import { StockRow } from "./StockRow";
import { SavedAnalyses } from "./SavedAnalyses";
import { StockSearch } from "./StockSearch";

const h2 = "mb-2 mt-6 text-base font-semibold";

/** Aktier – hold øje med: faste kursmønstre på kendte aktier + dem du selv følger. Ikke anbefalinger. */
export function StocksPage() {
  const { state, actions } = useFinance();
  const { stocks, stockAnalysis } = useServices();
  const [sort, setSortState] = useState<"nyeste" | "score">(() => { try { return localStorage.getItem("bb-stock-sort") === "score" ? "score" : "nyeste"; } catch { return "nyeste"; } });
  const setSort = (v: "nyeste" | "score") => { setSortState(v); try { localStorage.setItem("bb-stock-sort", v); } catch { /* ok */ } };
  const wl = useStockWatch({ symbols: state.data?.prefs?.stockWatch ?? [], clear: () => actions.setPrefs({ stockWatch: [] }) });
  const watchKey = wl.symbols.join(","), watch = useMemo(() => (watchKey ? watchKey.split(",") : []), [watchKey]);
  const symbols = useMemo(() => [...new Set([...STOCK_INDEXES, ...STOCK_UNIVERSE, ...watch])], [watch]);
  const res = useResource((s) => s.stocks.load(symbols), [symbols.join(",")]);
  const [open, setOpen] = useState<string | null>(null), [onlyNew, setOnlyNew] = useState(false), [busy, setBusy] = useState(false), [all, setAll] = useState<string | null>(null), [more, setMore] = useState(false);
  const views = useMemo(() => new Map((res.data ?? []).map((c) => [c.symbol, viewOf(c)])), [res.data]);
  const list = watchList(STOCK_UNIVERSE.concat(watch.filter((w) => !STOCK_UNIVERSE.includes(w))).flatMap((s) => (views.get(s) ? [views.get(s)!] : [])));
  const scores = useMemo(() => listScores(views.values(), stockAnalysis.list()), [views, stockAnalysis]);
  const byScore = (syms: readonly string[]) => (sort === "score" ? rankByScore(syms.map((s) => ({ chart: { symbol: s } })), scores).map((x) => x.chart.symbol) : [...syms]);
  const filtered = onlyNew ? list.filter((v) => v.fresh <= 3) : list, shown = sort === "score" ? rankByScore(filtered, scores) : filtered;
  const fail = (e: unknown) => actions.notify("error", e instanceof Error ? e.message : String(e));
  const [extra, setExtra] = useState<Map<string, StockView>>(new Map());
  const openHit = async (sym: string) => {
    if (!views.has(sym) && !extra.has(sym)) { try { const [c] = await stocks.load([sym]); if (!c) return actions.notify("error", "Kursen kunne ikke hentes lige nu."); setExtra((m) => new Map(m).set(sym, viewOf(c))); } catch (e) { return fail(e); } }
    setOpen(sym);
  };
  const refresh = async () => { setBusy(true); try { res.setData(await stocks.load(symbols, true)); } catch { /* beholder de gemte */ } finally { setBusy(false); } };
  const row = (sym: string, showSignals = true) => { const v = views.get(sym); return v ? <StockRow key={sym} v={v} mark={wl.mark(sym)} onOpen={() => setOpen(sym)} showSignals={showSignals} score={scores.get(sym)} /> : null; };
  const cur = open ? views.get(open) ?? extra.get(open) : null;

  return (
    <>
      <PageHeader title="Aktier" subtitle="Følg aktier med alarmer, find nye emner og lav en fuld analyse" />
      {res.error && !res.data && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{res.error}</p>}
      {!res.data ? (!res.error && <div className="grid gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {STOCK_INDEXES.map((s) => { const v = views.get(s); return v && (
              <Card key={s} className="p-3"><p className="text-xs text-muted-foreground">{s === "^GSPC" ? "USA (S&P 500)" : "Danmark (C25)"}</p>
                <p className={`text-lg font-semibold num ${toneOf(v.stats.change1d)}`}>{fmtPct(v.stats.change1d)}</p><p className="text-xs text-muted-foreground">1 år: <span className={`num ${toneOf(v.stats.change1y)}`}>{fmtPct(v.stats.change1y)}</span></p></Card>); })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link to="/aktier/find" className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3.5 transition-colors hover:bg-accent/40">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary"><Search size={17} /></span>
              <span><span className="block text-sm font-semibold">Find aktier</span><span className="block text-xs text-muted-foreground">Screener med over 300 aktier</span></span>
            </Link>
            <Link to="/aktier/watchlist" className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3.5 transition-colors hover:bg-accent/40">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary"><Bell size={17} /></span>
              <span><span className="block text-sm font-semibold">Mine aktier</span><span className="block text-xs text-muted-foreground">{watch.length ? `${watch.length} aktier · ${wl.alerts.filter((a) => a.active).length} alarmer` : "Ejede, watchlist og stjerne"}</span></span>
            </Link>
          </div>
          <BestBuyCard />
          <h2 className={h2}>Dine aktier <Link to="/aktier/watchlist" className="ml-1 text-sm font-medium text-primary">Alarmer</Link></h2>
          <Card className="p-0">
            <StockSearch markOf={wl.mark} onOpen={(h) => void openHit(h.symbol)} onMark={(h, k, on) => void wl.setMark(h.symbol, k, on, { name: h.name, currency: views.get(h.symbol)?.chart.currency ?? extra.get(h.symbol)?.chart.currency }).catch(fail)} />
            {!!watch.length && <ul className="divide-y divide-border border-t border-border">{[...byScore(watch)].sort((a, b) => markRank(wl.mark(a)) - markRank(wl.mark(b))).map((s) => row(s))}</ul>}
          </Card>
          <SavedAnalyses />

          <div className="mb-2 mt-6 flex items-center justify-between gap-2"><h2 className="text-base font-semibold">Hold øje med</h2>
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />Kun nye</label></div>
          <div role="radiogroup" aria-label="Sortér aktierne" className="mb-2 flex gap-1 rounded-xl bg-muted p-1 text-sm">
            {([["nyeste", "Nyeste mønstre"], ["score", "Højeste score"]] as const).map(([k, t]) => (
              <button key={k} type="button" role="radio" aria-checked={sort === k} onClick={() => setSort(k)} className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${sort === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{t}</button>
            ))}
          </div>
          <p className="mb-2 text-xs text-muted-foreground">Aktier, der lige nu gør noget usædvanligt. Tallet til venstre er samlet score (fuld analyse) eller teknisk score (kun kursen).</p>
          <Card className="p-0">{shown.length ? <>
            <ul className="divide-y divide-border">{(more ? shown : shown.slice(0, 8)).map((v) => row(v.chart.symbol))}</ul>
            {shown.length > 8 && <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="w-full border-t border-border py-3 text-sm font-medium text-primary">{more ? "Vis færre" : `Vis alle ${shown.length}`}</button>}
          </> : <p className="p-4 text-sm text-muted-foreground">Ingen {onlyNew ? "nye " : ""}mønstre lige nu.</p>}</Card>

          <h2 className={h2}>Alle aktier</h2>
          {STOCK_GROUPS.map((g) => (
            <Card key={g.title} className="mb-3 p-0">
              <button type="button" aria-expanded={all === g.title} onClick={() => setAll(all === g.title ? null : g.title)} className="flex w-full justify-between px-4 py-3 text-sm font-medium">{g.title}<span className="text-muted-foreground">{all === g.title ? "Skjul" : `Vis ${g.symbols.length}`}</span></button>
              {all === g.title && <ul className="divide-y divide-border border-t border-border">{byScore(g.symbols).map((s) => row(s, false))}</ul>}
            </Card>
          ))}

          <details className="group mt-6 rounded-2xl border border-border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">Sådan læser du mønstrene<ChevronDown size={16} className="text-muted-foreground transition-transform group-open:rotate-180" /></summary>
            <dl className="space-y-2 px-4 pb-4 text-sm">{STOCK_TERMS.map(([k, t]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="text-muted-foreground">{t}</dd></div>)}</dl>
          </details>
          <p className="mt-4 text-xs text-muted-foreground">Mønstrene er faste regler på lukkekurser og siger intet sikkert om fremtiden. Spred dine investeringer, og invester kun penge, du ikke skal bruge de næste år. Kurser fra Yahoo Finance (kan være forsinkede) – opdateres højst hver 6. time.</p>
          <button type="button" onClick={() => void refresh()} disabled={busy} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary"><RefreshCw size={14} className={busy ? "animate-spin" : ""} />Hent nyeste kurser</button>
        </>
      )}
      {cur && <StockDialog v={cur} mark={wl.mark(cur.chart.symbol)} onMark={(k, on) => { const c = cur.chart; void wl.setMark(c.symbol, k, on, { name: c.name, currency: c.currency }).catch(fail); }} onClose={() => setOpen(null)} />}
    </>
  );
}
