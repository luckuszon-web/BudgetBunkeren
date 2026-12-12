import { useMemo, useState } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { ChevronLeft, Sparkles, Star } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { macroLines } from "@/features/macro";
import { macroSnapshot } from "@/features/macro-advisor";
import { macroSummary } from "@/features/macro-summary";
import { useAction, useResource, useServices } from "@/features/services-context";
import { analysisPayload } from "@/features/stock-analysis-payload";
import { keyFinancials } from "@/features/stock-fundamentals";
import { areaScores, conflicts, scoreDiff, totalScore } from "@/features/stock-score";
import { technicalAnalysis } from "@/features/stock-technical";
import { STOCK_INDEXES } from "@/features/stock-universe";
import { useStockWatch } from "@/features/stock-watch";
import { fmtPct, fmtPrice, shortName, toneOf } from "@/features/stock-view";
import { todayIso } from "@/lib/today";
import type { SavedAnalysis } from "@/services/schemas-stocks";
import { AlertChanges, changeKey } from "./AlertChanges";
import { AlertSuggestions, suggestionKey } from "./AlertSuggestions";
import { AiCallToAction } from "./AiCallToAction";
import { AnalysisHero } from "./AnalysisHero";
import { ConclusionPanel } from "./ConclusionPanel";
import { ScoreChange } from "./ScoreChange";
import { FundamentalsPanel } from "./FundamentalsPanel";
import { MarketPanel } from "./MarketPanel";
import { NewsPanel } from "./NewsPanel";
import { ScorePanel } from "./ScorePanel";
import { TechnicalPanel } from "./TechnicalPanel";

/** Fuld analyse af én aktie: teknisk (beregnet i appen), regnskab, nyheder, marked og en samlet AI-vurdering med point. */
export function StockAnalysisPage() {
  const { s: symbol = "" } = useSearch({ from: "/aktier/analyse" });
  const { stockAnalysis } = useServices();
  const charts = useResource((sv) => sv.stocks.load([symbol, ...STOCK_INDEXES]), [symbol]);
  const chart = charts.data?.find((c) => c.symbol === symbol) ?? null, indexes = (charts.data ?? []).filter((c) => STOCK_INDEXES.includes(c.symbol) && c.symbol !== symbol);
  const data = useResource((sv) => (chart ? sv.stockAnalysis.data(symbol, shortName(chart), chart.currency).catch(() => null) : Promise.resolve(null)), [chart?.symbol]);
  const macro = useResource((sv) => sv.macro.load().catch(() => sv.macro.cached()));
  const [saved, setSaved] = useState<SavedAnalysis | null>(() => stockAnalysis.list().find((a) => a.symbol === symbol) ?? null);
  const act = useAction(), wl = useStockWatch(), watched = wl.has(symbol);
  const [diff, setDiff] = useState<ReturnType<typeof scoreDiff> | null>(null);
  const tech = useMemo(() => (chart ? technicalAnalysis(chart) : null), [chart]);
  const fin = useMemo(() => (chart && data.data?.fundamentals?.annual.length ? keyFinancials(data.data.fundamentals, chart.price, chart.currency, data.data.fx) : null), [chart, data.data]);
  const ai = saved?.ai ?? null;
  const areas = ai && tech ? areaScores(tech.score, ai) : null;
  const area = (k: string) => areas?.find((a) => a.key === k);

  const run = () => act.run(async () => {
    if (!chart || !tech) return;
    const m = macro.data ? (() => { const l = macroLines(macro.data!); return macroSnapshot(l, macroSummary(l)); })() : null;
    const payload = analysisPayload({ chart, tech, fin, data: data.data, indexes, macro: m, today: todayIso(), alerts: wl.alertsFor(symbol) });
    const res = await stockAnalysis.analyze(payload);
    const a: SavedAnalysis = { symbol, name: shortName(chart), currency: chart.currency, date: todayIso(), price: chart.price, technical: tech.score, ai: res, handled: [] };
    stockAnalysis.save(a); setDiff(saved ? scoreDiff(saved, a) : null); setSaved(a);
    // Følger man aktien, gemmes et sammendrag på watchlisten (score, anbefaling, kurs) – fejl her stopper ikke analysen
    if (wl.has(symbol)) await wl.saveWatch({ symbol, last_analysis: { date: a.date, score: totalScore(areaScores(tech.score, res)), technical: tech.score, recommendation: res.recommendation, price: chart.price, suggestions: res.alerts } }).catch(() => undefined);
  });
  const handle = (keys: string[]) => { if (!saved) return; const n = { ...saved, handled: [...saved.handled, ...keys] }; stockAnalysis.save(n); setSaved(n); };
  const follow = () => act.run(async () => { if (chart) await wl.toggle(symbol, { name: chart.name, currency: chart.currency }); });

  if (!symbol) return <p className="text-sm text-muted-foreground">Vælg en aktie under <Link to="/aktier" className="text-primary">Aktier</Link>.</p>;
  return (
    <>
      <Link to="/aktier" className="mb-2 inline-flex items-center gap-1 text-sm text-primary"><ChevronLeft size={16} /> Aktier</Link>
      <PageHeader title={chart ? shortName(chart) : symbol} subtitle="Fuld analyse – teknisk og fundamental vurdering" />
      {charts.error && !chart && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{charts.error}</p>}
      {!chart || !tech ? (!charts.error && <div className="grid gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div>) : (
        <div className="grid gap-4">
          <AnalysisHero chart={chart} date={tech.date} watched={watched} canFollow={wl.ready} busy={act.busy} onFollow={() => void follow()} />
          {areas && ai && <ScorePanel areas={areas} recommendation={ai.recommendation} conflicts={conflicts(areas, tech.values.rsi, ai.recommendation)} confidence={ai.confidence.score} />}
          <AiCallToAction busy={act.busy} techScore={tech.score} hasAi={!!ai} disabled={data.loading} onRun={() => void run()}
            savedText={saved ? `Seneste vurdering ${saved.date} ved kurs ${fmtPrice(saved.price, saved.currency)}` : undefined} />
          {act.error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{act.error}</p>}
          {diff && <ScoreChange d={diff} />}
          {ai && <ConclusionPanel ai={ai} currency={chart.currency} date={saved!.date} />}
          {ai && saved && <AlertChanges list={ai.alertChanges.filter((c) => !saved.handled.includes(changeKey(c)))} currency={chart.currency} wl={wl} onHandled={handle} />}
          {ai && saved && <AlertSuggestions list={ai.alerts.filter((x) => !saved.handled.includes(suggestionKey(x)))} symbol={symbol} name={chart.name} currency={chart.currency} date={saved.date} techScore={tech.score} wl={wl} onHandled={handle} />}
          <TechnicalPanel chart={chart} tech={tech} />
          {data.loading && !data.data ? <Skeleton className="h-40" /> : <NewsPanel news={data.data?.news ?? []} ai={ai?.news} area={area("nyheder")} />}
          {data.loading && !data.data ? <Skeleton className="h-60" /> : <FundamentalsPanel fin={fin} area={area("regnskab")} value={area("vaerdi")} />}
          <MarketPanel indexes={indexes} area={area("marked")} />
          <p className="text-xs text-muted-foreground">Analysen er et beslutningsstøtteværktøj – ikke personlig investeringsrådgivning, og ingen garanti for fremtidigt afkast. Kurser, regnskaber og nyheder fra Yahoo Finance (uofficielt, kan være forsinket eller mangelfuldt). Den tekniske analyse beregnes af appen; resten vurderes af AI ud fra de viste data.</p>
        </div>
      )}
    </>
  );
}
