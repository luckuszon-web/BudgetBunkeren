import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { BusyPanel } from "@/components/ui/BusyPanel";
import { Card } from "@/components/ui/Card";
import { useFinance } from "@/features/finance-store";
import { itemsFromCharts, itemsFromScan, notCovered, rankItems } from "@/features/screen-items";
import { useAction, useResource, useServices } from "@/features/services-context";
import { DEFAULT_SOURCES, DEFAULT_SOURCES_SCAN, SCREEN_SOURCES } from "@/features/stock-screener";
import { viewOf, type StockView } from "@/features/stock-view";
import { todayIso } from "@/lib/today";
import type { ScanRow } from "@/services/stock-scan-repository";
import { useStockWatch } from "@/features/stock-watch";
import type { MarkKind } from "@/features/stock-marks";
import type { StockChart } from "@/services/stocks-repository";
import { StockDialog } from "./StockDialog";
import { ScreenerResults } from "./ScreenerResults";

// Seneste scanning huskes, mens appen er åben (ikke på enheden)
type Found = { sources: string[]; scan: ScanRow[]; charts: StockChart[]; scanDate: string | null };
let last: Found | null = null;
/** Kun til tests: glem seneste søgning. */
export const resetScreener = () => { last = null; };

/** Screener: gennemgå mange aktier og vis dem med de højeste scorer – emner at kigge nærmere på, ikke anbefalinger. */
export function ScreenerPage() {
  const { state, actions } = useFinance();
  const { stocks, stockAnalysis, stockScan } = useServices();
  const wl = useStockWatch({ symbols: state.data?.prefs?.stockWatch ?? [], clear: () => actions.setPrefs({ stockWatch: [] }) }), watch = wl.symbols;
  const nightly = useResource((sv) => sv.stockScan.list().catch(() => null));
  const [picked, setSources] = useState<string[] | null>(last?.sources ?? null);
  const sources = picked ?? (nightly.data ? DEFAULT_SOURCES_SCAN : DEFAULT_SOURCES);
  const [found, setFound] = useState<Found | null>(last);
  const [progress, setProgress] = useState<{ text: string; ratio?: number } | null>(null), [open, setOpen] = useState<StockView | null>(null);
  const act = useAction();
  const items = useMemo(() => (found ? rankItems([itemsFromScan(found.scan, stockAnalysis.list()), itemsFromCharts(found.charts, stockAnalysis.list())]) : []), [found, stockAnalysis]);
  const toggleSource = (id: string) => setSources(sources.includes(id) ? sources.filter((x) => x !== id) : [...sources, id]);
  const markIt = (sym: string, k: MarkKind, on: boolean) => { const it = items.find((x) => x.symbol === sym); void wl.setMark(sym, k, on, it && { name: it.name, currency: it.currency }).catch((e) => actions.notify("error", e instanceof Error ? e.message : String(e))); };

  // Faste lister tages fra nattens scanning (hvis den findes); resten – og Yahoos skiftende lister – hentes nu.
  // "Søg igen" henter friske kurser for det, der hentes nu (ellers bruges de gemte fra de seneste 6 timer).
  const scan = (force = false) => act.run(async () => {
    setProgress({ text: "Finder aktier i de valgte lister …" });
    const rows = force ? await stockScan.list().catch(() => null) : nightly.data;
    const chosen = SCREEN_SOURCES.filter((s) => sources.includes(s.id));
    const fixed = [...new Set(chosen.flatMap((s) => s.symbols ?? []))];
    const yahoo = (await Promise.all(chosen.filter((s) => !s.symbols).map((s) => stocks.screener(s.id).catch(() => [])))).flat();
    const live = [...new Set([...notCovered(fixed, rows, todayIso()), ...yahoo])], want = new Set(fixed);
    const scanUsed = (rows ?? []).filter((r) => want.has(r.symbol) && !live.includes(r.symbol));
    const charts = live.length ? await stocks.scan(live, (d, t) => setProgress({ text: `Henter kurser og beregner score … ${d} af ${t}`, ratio: d / t }), force) : [];
    const res = { sources, scan: scanUsed, charts, scanDate: scanUsed.reduce<string | null>((m, r) => (r.bar && (!m || r.bar > m) ? r.bar : m), null) };
    last = res; setFound(res);
  }).finally(() => setProgress(null));
  const openItem = async (sym: string) => {
    const it = items.find((x) => x.symbol === sym);
    if (it?.chart) { setOpen(viewOf(it.chart)); return; }
    try { const [c] = await stocks.load([sym]); if (c) setOpen(viewOf(c)); } catch (e) { actions.notify("error", e instanceof Error ? e.message : String(e)); }
  };

  const cur = open;
  return (
    <>
      <Link to="/aktier" className="mb-2 inline-flex items-center gap-1 text-sm text-primary"><ChevronLeft size={16} /> Aktier</Link>
      <PageHeader title="Find aktier" subtitle="Screener – aktier med de højeste scorer lige nu" />
      <Card>
        <p className="mb-2 text-sm font-medium">Hvor skal der ledes?</p>
        <div className="flex flex-wrap gap-2">
          {SCREEN_SOURCES.map((s) => (
            <button key={s.id} type="button" aria-pressed={sources.includes(s.id)} onClick={() => toggleSource(s.id)} title={s.hint}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${sources.includes(s.id) ? "border-primary bg-primary/15 font-medium text-foreground" : "border-border text-muted-foreground hover:bg-accent"}`}>{s.title}
              {s.symbols && <span className="ml-1 text-xs num">{s.symbols.length}</span>}</button>
          ))}
        </div>
        <Button variant="primary" className="mt-3 w-full" icon={<Search size={16} />} onClick={() => void scan(!!found)} busy={act.busy} disabled={!sources.length}>{act.busy ? "Søger …" : found ? "Søg igen med nye kurser" : "Find aktier"}</Button>
        <p className="mt-2 text-xs text-muted-foreground">{nightly.data ? `Nattens scanning dækker ${nightly.data.length} aktier, så de faste lister vises med det samme. ` : ""}Bruger den tekniske score (kursen) – gratis og uden AI. Aktier, du har lavet en fuld analyse af, vises med samlet score. Yahoos lister (USA) skifter løbende og giver nye navne hver gang.</p>
      </Card>
      {act.busy && <div className="mt-3"><BusyPanel title={progress?.text ?? "Søger …"} progress={progress?.ratio} /></div>}
      {act.error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{act.error}</p>}
      {found && !act.busy && (
        <>
          {found.scanDate && <p className="mt-4 text-xs text-muted-foreground">{found.scan.length} aktier fra nattens scanning (lukkekurser {found.scanDate}){found.charts.length ? ` + ${found.charts.length} hentet nu` : ""}.</p>}
          <ScreenerResults key={items.length + found.sources.join()} all={items} scanned={items.length} watch={watch} markOf={wl.mark} onOpen={(sym) => void openItem(sym)} />
          <p className="mt-2 text-xs text-muted-foreground">Tryk på en aktie og vælg "Fuld analyse" for også at få regnskab, nyheder og en samlet vurdering.</p>
        </>
      )}
      <p className="mt-4 text-xs text-muted-foreground">En høj score betyder "værd at kigge nærmere på" – ikke et køb. Scoren bygger på kursens mønstre og siger intet sikkert om fremtiden.</p>
      {cur && <StockDialog v={cur} mark={wl.mark(cur.chart.symbol)} onMark={(k, on) => markIt(cur.chart.symbol, k, on)} onClose={() => setOpen(null)} />}
    </>
  );
}
