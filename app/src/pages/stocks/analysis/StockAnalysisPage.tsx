import { useMemo, useState } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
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
import type { MarkKind } from "@/features/stock-marks";
import { fmtPct, fmtPrice, shortName, toneOf } from "@/features/stock-view";
import { todayIso } from "@/lib/today";
import type { SavedAnalysis } from "@/services/schemas-stocks";
import { AlertChanges, changeKey } from "./AlertChanges";
import { AlertSuggestions, suggestionKey } from "./AlertSuggestions";
import { AiCallToAction } from "./AiCallToAction";
import { CompanyCard } from "./CompanyCard";
import { isCrypto } from "../../../../../supabase/functions/_shared/yahoo.ts";
import { AnalysisHero } from "./AnalysisHero";
import { ConclusionPanel } from "./ConclusionPanel";
import { ScoreChange } from "./ScoreChange";
import { FundamentalsPanel } from "./FundamentalsPanel";
import { MarketPanel } from "./MarketPanel";
import { NewsPanel } from "./NewsPanel";
import { VerdictCard } from "./VerdictCard";
import { AnalysisTabs, type AnalysisTab } from "./AnalysisTabs";
import { alertIdeas, alreadyActive } from "@/features/stock-alert-ideas";
import { TechnicalPanel } from "./TechnicalPanel";
import { deepAnalysis } from "@/features/stock-deep";
import { PriceChartCard } from "./PriceChartCard";
import { QualityCard } from "./QualityCard";
import { RiskCard } from "./RiskCard";
import { ScenarioCard } from "./ScenarioCard";
import { ValuationHistoryCard } from "./ValuationHistoryCard";

/** Fuld analyse af én aktie: teknisk (beregnet i appen), regnskab, nyheder, marked og en samlet AI-vurdering med point. */
export function StockAnalysisPage() {
  const { s: symbol = "" } = useSearch({ from: "/aktier/analyse" });
  const { stockAnalysis } = useServices();
  const charts = useResource((sv) => sv.stocks.load([symbol, ...STOCK_INDEXES]), [symbol]);
  const chart = charts.data?.find((c) => c.symbol === symbol) ?? null;
  const indexes = useMemo(() => (charts.data ?? []).filter((c) => STOCK_INDEXES.includes(c.symbol) && c.symbol !== symbol), [charts.data, symbol]);
  const data = useResource((sv) => (chart ? sv.stockAnalysis.data(symbol, shortName(chart), chart.currency).catch(() => null) : Promise.resolve(null)), [chart?.symbol]);
  const macro = useResource((sv) => sv.macro.load().catch(() => sv.macro.cached()));
  const [saved, setSaved] = useState<SavedAnalysis | null>(() => stockAnalysis.list().find((a) => a.symbol === symbol) ?? null);
  const act = useAction(), wl = useStockWatch(), mark = wl.mark(symbol);
  const [diff, setDiff] = useState<ReturnType<typeof scoreDiff> | null>(null);
  const [tab, setTab] = useState<AnalysisTab>("overblik"), [skipped, setSkipped] = useState<string[]>([]);
  const tech = useMemo(() => (chart ? technicalAnalysis(chart) : null), [chart]);
  const fin = useMemo(() => (chart && data.data?.fundamentals?.annual.length ? keyFinancials(data.data.fundamentals, chart.price, chart.currency, data.data.fx) : null), [chart, data.data]);
  const deep = useMemo(() => (chart ? deepAnalysis(chart, data.data, fin, indexes) : null), [chart, data.data, fin, indexes]);
  const ai = saved?.ai ?? null;
  const areas = ai && tech ? areaScores(tech.score, ai) : null;
  const area = (k: string) => areas?.find((a) => a.key === k);

  const run = () => act.run(async () => {
    if (!chart || !tech) return;
    const m = macro.data ? (() => { const l = macroLines(macro.data!); return macroSnapshot(l, macroSummary(l)); })() : null;
    const payload = analysisPayload({ chart, tech, fin, data: data.data, indexes, macro: m, today: todayIso(), alerts: wl.alertsFor(symbol), deep: deep ?? undefined });
    const res = await stockAnalysis.analyze(payload);
    const a: SavedAnalysis = { symbol, name: shortName(chart), currency: chart.currency, date: todayIso(), price: chart.price, technical: tech.score, ai: res, handled: [] };
    stockAnalysis.save(a); setDiff(saved ? scoreDiff(saved, a) : null); setSaved(a);
    // Følger man aktien, gemmes et sammendrag på watchlisten (score, anbefaling, kurs) – fejl her stopper ikke analysen
    if (wl.has(symbol)) await wl.saveWatch({ symbol, last_analysis: { date: a.date, score: totalScore(areaScores(tech.score, res)), technical: tech.score, recommendation: res.recommendation, price: chart.price, suggestions: res.alerts } }).catch(() => undefined);
  });
  const handle = (keys: string[]) => { setSkipped((k) => [...k, ...keys]); if (!saved) return; const n = { ...saved, handled: [...saved.handled, ...keys] }; stockAnalysis.save(n); setSaved(n); };
  // Alarmforslag: AI'ens, hvis analysen har dem – ellers appens egne ud fra niveauer og signaler (virker også uden AI)
  const fromAi = !!ai?.alerts.length;
  const ideas = useMemo(() => (tech ? (fromAi ? ai!.alerts : alertIdeas(tech, ai)) : []), [tech, ai, fromAi]);
  const done = new Set([...skipped, ...(saved?.handled ?? [])]), mine = wl.alertsFor(symbol);
  const shown = ideas.filter((x) => !done.has(suggestionKey(x)) && !alreadyActive(x, mine));
  const setMark = (k: MarkKind, on: boolean) => act.run(async () => { if (chart) await wl.setMark(symbol, k, on, { name: chart.name, currency: chart.currency }); });

  if (!symbol) return <p className="text-sm text-muted-foreground">Vælg en aktie under <Link to="/aktier" className="text-primary">Aktier</Link>.</p>;
  return (
    <>
      <Link to="/aktier" className="mb-2 inline-flex items-center gap-1 text-sm text-primary"><ChevronLeft size={16} /> Aktier</Link>
      <PageHeader title={chart ? shortName(chart) : symbol} subtitle="Fuld analyse – teknisk og fundamental vurdering" />
      {charts.error && !chart && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{charts.error}</p>}
      {!chart || !tech ? (!charts.error && <div className="grid gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div>) : (
        <div className="grid gap-4">
          <AnalysisHero chart={chart} date={tech.date} mark={mark} canFollow={wl.ready} busy={act.busy} onMark={(k, on) => void setMark(k, on)} />
          <AnalysisTabs tab={tab} onTab={setTab} />
          <div className="grid gap-4" hidden={tab !== "overblik"}>
            <PriceChartCard chart={chart} history={data.data?.history ?? null} />
            {ai && areas && saved && !act.busy && <VerdictCard ai={ai} areas={areas} conflicts={conflicts(areas, tech.values.rsi, ai.recommendation)} currency={chart.currency} disabled={data.loading}
              savedText={`Vurderet ${saved.date} ved kurs ${fmtPrice(saved.price, saved.currency)}`} onRun={() => void run()} />}
            <AiCallToAction busy={act.busy} techScore={tech.score} hasAi={!!ai} disabled={data.loading} onRun={() => void run()} />
            {ai && !act.busy && <ScenarioCard ai={ai} price={chart.price} currency={chart.currency} />}
            {ai?.company && !act.busy && <CompanyCard c={ai.company} crypto={isCrypto(symbol)} />}
            {act.error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{act.error}</p>}
            {diff && <ScoreChange d={diff} />}
            {ai && saved && <AlertChanges list={ai.alertChanges.filter((c) => !saved.handled.includes(changeKey(c)))} currency={chart.currency} wl={wl} onHandled={handle} />}
            {wl.ready && <AlertSuggestions list={shown} fromAi={fromAi} symbol={symbol} name={chart.name} currency={chart.currency} date={saved?.date ?? tech.date} techScore={tech.score} wl={wl} onHandled={handle} />}
            {ai && <ConclusionPanel ai={ai} />}
          </div>
          <div className="grid gap-4" hidden={tab !== "teknisk"}><TechnicalPanel chart={chart} tech={tech} />{deep && <RiskCard risk={deep.risk} />}</div>
          <div className="grid gap-4" hidden={tab !== "regnskab"}>{data.loading && !data.data ? <Skeleton className="h-60" /> : <>
            <FundamentalsPanel fin={fin} area={area("regnskab")} value={area("vaerdi")} crypto={isCrypto(symbol)} />
            {deep?.quality && <QualityCard q={deep.quality} fscore={deep.fscore} />}
            {fin && (deep?.hist || deep?.dcf) && <ValuationHistoryCard hist={deep.hist} dcf={deep.dcf} pe={fin.valuation.pe} ps={fin.valuation.ps} currency={chart.currency} finCurrency={fin.currency} />}
          </>}</div>
          <div className="grid gap-4" hidden={tab !== "nyheder"}>
            {data.loading && !data.data ? <Skeleton className="h-40" /> : <NewsPanel news={data.data?.news ?? []} ai={ai?.news} area={area("nyheder")} />}
            <MarketPanel indexes={indexes} area={area("marked")} />
          </div>
          <p className="text-xs text-muted-foreground">Analysen er et beslutningsstøtteværktøj – ikke personlig investeringsrådgivning, og ingen garanti for fremtidigt afkast. Kurser, regnskaber og nyheder fra Yahoo Finance (uofficielt, kan være forsinket eller mangelfuldt). Den tekniske analyse beregnes af appen; resten vurderes af AI ud fra de viste data.{isCrypto(symbol) && " Kryptovaluta er ikke en virksomhed, har intet regnskab og kan svinge meget mere end aktier – du kan miste hele beløbet."}</p>
        </div>
      )}
    </>
  );
}
