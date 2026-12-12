import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { BusyPanel } from "@/components/ui/BusyPanel";
import { Card } from "@/components/ui/Card";
import { useFinance } from "@/features/finance-store";
import { useAction, useServices } from "@/features/services-context";
import { SCREEN_SOURCES, screenRows } from "@/features/stock-screener";
import { useStockWatch } from "@/features/stock-watch";
import type { StockChart } from "@/services/stocks-repository";
import { StockDialog } from "./StockDialog";
import { StockRow } from "./StockRow";

// Seneste scanning huskes, mens appen er åben (ikke på enheden)
let last: { sources: string[]; charts: StockChart[] } | null = null;

/** Screener: gennemgå mange aktier og vis dem med de højeste scorer – emner at kigge nærmere på, ikke anbefalinger. */
export function ScreenerPage() {
  const { state, actions } = useFinance();
  const { stocks, stockAnalysis } = useServices();
  const wl = useStockWatch({ symbols: state.data?.prefs?.stockWatch ?? [], clear: () => actions.setPrefs({ stockWatch: [] }) }), watch = wl.symbols;
  const [sources, setSources] = useState<string[]>(last?.sources ?? ["dk", "norden", "europa", "usa"]);
  const [charts, setCharts] = useState<StockChart[] | null>(last?.charts ?? null);
  const [uptrend, setUptrend] = useState(false), [minScore, setMinScore] = useState(0), [progress, setProgress] = useState<{ text: string; ratio?: number } | null>(null), [open, setOpen] = useState<string | null>(null);
  const act = useAction();
  const rows = useMemo(() => (charts ? screenRows(charts, stockAnalysis.list(), { uptrend, minScore }) : []), [charts, uptrend, minScore, stockAnalysis]);
  const toggleSource = (id: string) => setSources((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleWatch = (sym: string) => { const c = charts?.find((x) => x.symbol === sym); void wl.toggle(sym, c && { name: c.name, currency: c.currency }).catch((e) => actions.notify("error", e instanceof Error ? e.message : String(e))); };

  const scan = () => act.run(async () => {
    setProgress({ text: "Finder aktier i de valgte lister …" });
    const lists = await Promise.all(SCREEN_SOURCES.filter((s) => sources.includes(s.id)).map((s) => s.symbols ?? stocks.screener(s.id).catch(() => [])));
    const symbols = [...new Set(lists.flat())];
    const found = await stocks.scan(symbols, (d, t) => setProgress({ text: `Henter kurser og beregner score … ${d} af ${t}`, ratio: d / t }));
    last = { sources, charts: found }; setCharts(found);
  }).finally(() => setProgress(null));

  const cur = open ? rows.find((r) => r.view.chart.symbol === open)?.view : null;
  return (
    <>
      <Link to="/aktier" className="mb-2 inline-flex items-center gap-1 text-sm text-primary"><ChevronLeft size={16} /> Aktier</Link>
      <PageHeader title="Find aktier" subtitle="Screener – aktier med de højeste scorer lige nu" />
      <Card>
        <p className="mb-2 text-sm font-medium">Hvor skal der ledes?</p>
        <div className="flex flex-wrap gap-2">
          {SCREEN_SOURCES.map((s) => (
            <button key={s.id} type="button" aria-pressed={sources.includes(s.id)} onClick={() => toggleSource(s.id)} title={s.hint}
              className={`rounded-full border px-3 py-1.5 text-sm ${sources.includes(s.id) ? "border-primary bg-primary/15 font-medium text-foreground" : "border-border text-muted-foreground"}`}>{s.title}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={uptrend} onChange={(e) => setUptrend(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />Kun optrend</label>
          <label className="flex items-center gap-1.5">Mindst
            <select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} className="rounded-lg border border-border bg-background px-2 py-1">
              {[0, 55, 70, 85].map((v) => <option key={v} value={v}>{v ? `${v} point` : "alle"}</option>)}
            </select></label>
        </div>
        <Button variant="primary" className="mt-3 w-full" icon={<Search size={16} />} onClick={() => void scan()} busy={act.busy} disabled={!sources.length}>{act.busy ? "Søger …" : charts ? "Søg igen" : "Find aktier"}</Button>
        <p className="mt-2 text-xs text-muted-foreground">Bruger den tekniske score (kursen) – gratis og uden AI. Aktier, du har lavet en fuld analyse af, vises med samlet score. Yahoos lister dækker kun USA.</p>
      </Card>
      {act.busy && <div className="mt-3"><BusyPanel title={progress?.text ?? "Søger …"} progress={progress?.ratio} /></div>}
      {act.error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{act.error}</p>}
      {charts && !act.busy && (
        <>
          <h2 className="mb-2 mt-6 text-base font-semibold">Højeste scorer ({rows.length} af {charts.length})</h2>
          <Card className="p-0">
            {rows.length ? <ul className="divide-y divide-border">{rows.map((r) => (
              <StockRow key={r.view.chart.symbol} v={r.view} score={r.score} watched={watch.includes(r.view.chart.symbol)} onOpen={() => setOpen(r.view.chart.symbol)} showSignals={false} />
            ))}</ul> : <p className="p-4 text-sm text-muted-foreground">Ingen aktier opfylder kravene. Prøv at fjerne et filter.</p>}
          </Card>
          <p className="mt-2 text-xs text-muted-foreground">Tryk på en aktie og vælg "Fuld analyse" for også at få regnskab, nyheder og en samlet vurdering.</p>
        </>
      )}
      <p className="mt-4 text-xs text-muted-foreground">En høj score betyder "værd at kigge nærmere på" – ikke et køb. Scoren bygger på kursens mønstre og siger intet sikkert om fremtiden.</p>
      {cur && <StockDialog v={cur} watched={watch.includes(cur.chart.symbol)} onToggle={() => toggleWatch(cur.chart.symbol)} onClose={() => setOpen(null)} />}
    </>
  );
}
