import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFinance } from "@/features/finance-store";
import { useResource, useServices } from "@/features/services-context";
import { WATCH_FILTERS, inFilter, recentlyFired, type WatchFilter } from "@/features/stock-alert-form";
import { listScores, rankByScore } from "@/features/stock-ranking";
import { technicalAnalysis } from "@/features/stock-technical";
import { useStockWatch } from "@/features/stock-watch";
import { viewOf } from "@/features/stock-view";
import { todayIso } from "@/lib/today";
import { describeRule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";
import { WatchDialog } from "./WatchDialog";
import { WatchRow } from "./WatchRow";

/** Smart Watchlist: fulgte aktier med status, niveauer og alarmer, som serveren tjekker efter børsernes lukning. */
export function WatchlistPage() {
  const { state, actions } = useFinance(), { stockAnalysis } = useServices(), today = todayIso();
  const api = useStockWatch({ symbols: state.data?.prefs?.stockWatch ?? [], clear: () => actions.setPrefs({ stockWatch: [] }) });
  const [filter, setFilter] = useState<WatchFilter>("alle"), [open, setOpen] = useState<string | null>(null);
  const syms = api.symbols.join(",");
  const res = useResource((s) => (api.symbols.length ? s.stocks.load(api.symbols) : Promise.resolve([])), [syms]);
  const views = useMemo(() => new Map((res.data ?? []).map((c) => [c.symbol, viewOf(c)])), [res.data]);
  const scores = useMemo(() => listScores(views.values(), stockAnalysis.list()), [views, stockAnalysis]);
  const shown = rankByScore(api.watch.map((w) => ({ w, chart: { symbol: w.symbol } })), scores).filter(({ w }) => inFilter(filter, w, api.alertsFor(w.symbol), scores.get(w.symbol), today));
  const fired = api.alerts.filter((a) => recentlyFired(a, today)).sort((a, b) => (b.last_fired_at ?? "").localeCompare(a.last_fired_at ?? ""));
  const cur = open ? api.item(open) : null, curView = open ? views.get(open) ?? null : null;

  return (
    <>
      <Link to="/aktier" className="mb-2 inline-flex items-center gap-1 text-sm text-primary"><ChevronLeft size={16} /> Aktier</Link>
      <PageHeader title="Mine aktier" subtitle="Ejede, watchlist og stjernemarkerede – du får besked, når noget sker" />
      {api.local && api.ready && <p className="mb-3 rounded-xl bg-warning/10 p-3 text-sm">Databasen mangler en opdatering, så listen gemmes kun på denne enhed, og alarmerne tjekkes ikke automatisk. Kør opdater.html for at slå overvågningen til.</p>}
      {api.error && <p role="alert" className="mb-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{api.error}</p>}
      {!api.ready ? (!api.error && <div className="grid gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>) : (
        <>
          {!!fired.length && (
            <Card className="mb-4"><h2 className="mb-1 text-sm font-semibold">Gav besked den seneste uge</h2>
              <ul className="space-y-1 text-sm">{fired.slice(0, 5).map((a) => <li key={a.id}><button type="button" onClick={() => setOpen(a.symbol)} className="text-left"><b>{api.item(a.symbol)?.name || a.symbol}</b> – {a.title} <span className="text-xs text-muted-foreground">({describeRule(a.rule)})</span></button></li>)}</ul>
            </Card>
          )}
          <div role="radiogroup" aria-label="Filtrér mine aktier" className="mb-3 flex flex-wrap gap-1.5">
            {WATCH_FILTERS.map(([k, t]) => (
              <button key={k} type="button" role="radio" aria-checked={filter === k} onClick={() => setFilter(k)}
                className={`rounded-full border px-3 py-1 text-sm ${filter === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}>{t}</button>
            ))}
          </div>
          <Card className="p-0">
            {shown.length ? <ul className="divide-y divide-border">{shown.map(({ w }) => <WatchRow key={w.symbol} w={w} v={views.get(w.symbol) ?? null} alerts={api.alertsFor(w.symbol)} score={scores.get(w.symbol)} today={today} onOpen={() => setOpen(w.symbol)} />)}</ul>
              : <p className="p-4 text-sm text-muted-foreground">{api.watch.length ? "Ingen aktier passer til filteret." : <>Du har ingen markerede aktier. Tryk <b>Ejer</b>, <b>Watchlist</b> eller <b>Stjerne</b> på en aktie under <Link to="/aktier" className="text-primary underline">Aktier</Link> eller <Link to="/aktier/find" className="text-primary underline">Find aktier</Link>.</>}</p>}
          </Card>
          {res.error && <p className="mt-2 text-xs text-muted-foreground">Kurserne kunne ikke hentes lige nu.</p>}
          <p className="mt-4 text-xs text-muted-foreground">Alarmer tjekkes på afsluttede handelsdage om aftenen. Ejede aktier får en kort AI-rapport hver lørdag – slå den fra pr. aktie i aktiens vindue. Slå beskederne til/fra under Indstillinger → Notifikationer → Aktiealarmer. Alarmer er påmindelser om at kigge nærmere – ikke anbefalinger.</p>
        </>
      )}
      {cur && <WatchDialog item={cur} view={curView} techScore={curView ? technicalAnalysis(curView.chart).score : null} api={api} onClose={() => setOpen(null)} />}
    </>
  );
}
