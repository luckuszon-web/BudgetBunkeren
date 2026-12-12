import { PeriodPicker } from "@/components/layout/PeriodPicker";
import { useMemo, useState, type ReactNode } from "react";
import { LayoutGrid, Plus, RotateCcw } from "lucide-react";
import { ManualDialog } from "@/pages/transactions/ManualDialog";
import { useDashLayout, type DashCardId } from "@/features/dashboard-layout";
import { DashGrid } from "./DashGrid";
import { Button } from "@/components/ui/Button";
import { useFinance } from "@/features/finance-store";
import { keyFigures } from "@/features/key-figures";
import { planFigures } from "@/features/plan-figures";
import { scoreFor } from "@/features/score";
import { useResource } from "@/features/services-context";
import { shiftMonth } from "@/lib/finance-engine";
import { currentMonth } from "@/lib/today";
import { ForecastCard } from "./ForecastCard";
import { GettingStartedCard } from "./GettingStartedCard";
import { HeroCard } from "./HeroCard";
import { KeyFiguresCard } from "./KeyFiguresCard";
import { IncomeExpenseCard } from "./IncomeExpenseCard";
import { InsightsCard } from "./InsightsCard";
import { ScoreCard } from "./ScoreCard";
import { SpendHeatmapCard } from "./SpendHeatmapCard";
import { AlertBar } from "./AlertBar";
import { BankSetupGuide } from "@/pages/setup/BankSetupGuide";
import { DonutCard } from "./DonutCard";
import { PaceCard } from "./PaceCard";
import { PaydayCard } from "./PaydayCard";
import { UpcomingBillsCard } from "./UpcomingBillsCard";
import { ReportCard } from "./ReportCard";
import { MonthCheckCard } from "./MonthCheckCard";
import { SyncStatus } from "./SyncStatus";

export function DashboardPage() {
  const { state, derived, user } = useFinance();
  // Planlæg (konti, gæld, formue) giver ekstra point i scoren og nøgletal. Mangler de → udelades.
  const plan = useResource((s) => s.plan.fetchPlan(user?.id ?? "").catch(() => null), [user?.id]);
  const assets = plan.data?.assets ?? null;
  const extra = useMemo(() => {
    if (!derived) return null;
    const month = state.period.gran === "month" ? state.period.key : currentMonth();
    const x = derived.scoreCtx;
    return { score: assets?.length ? scoreFor(month, { ...x, assets }) : derived.score,
      figures: keyFigures(x, planFigures(assets)) };
  }, [derived, assets, state.period]);
  const dash = useDashLayout();
  const [editing, setEditing] = useState(false), [cash, setCash] = useState(false);
  if (!derived || !extra) return null;
  const cards: Record<DashCardId, ReactNode> = {
    hero: <HeroCard d={derived} />,
    score: <ScoreCard score={extra.score} />,
    figures: <KeyFiguresCard figures={extra.figures} />,
    incomeExpense: <IncomeExpenseCard />,
    insights: <InsightsCard insights={derived.insights} />,
    payday: <PaydayCard />,
    upcoming: <UpcomingBillsCard />,
    pace: <PaceCard />,
    forecast: <ForecastCard f={derived.forecast} month={shiftMonth(currentMonth(), 1)} />,
    donut: <DonutCard />,
    heatmap: <SpendHeatmapCard />,
  };
  return (
    <>
      {/* Mobil: titel med + og Tilpas til højre, periodevælger på egen linje. Computer: alt på én linje som før. */}
      <div className="mb-5 flex flex-wrap items-center gap-2 md:items-end md:gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold md:text-3xl">Overblik</h1>
          <div className="mt-1 text-sm text-muted-foreground"><SyncStatus /></div>
        </div>
        <button type="button" aria-label="Tilføj kontantkøb" title="Tilføj kontantkøb" onClick={() => setCash(true)}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground hover:bg-muted"><Plus size={18} /></button>
        <button type="button" aria-label="Tilpas forsiden" title="Tilpas forsiden" aria-pressed={editing} onClick={() => setEditing((e) => !e)}
          className={`grid size-10 shrink-0 place-items-center rounded-full border ${editing ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}>
          <LayoutGrid size={18} />
        </button>
        <div className="basis-full md:basis-auto"><PeriodPicker /></div>
      </div>
      {!editing && <><MonthCheckCard /><BankSetupGuide fallback={<GettingStartedCard />} /><AlertBar /><ReportCard /></>}
      <DashGrid dash={dash} cards={cards} editing={editing} />
      <ManualDialog open={cash} onClose={() => setCash(false)} />
      {editing ? <>
        <div className="h-24" />
        <div role="region" aria-label="Tilpas forsiden" className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-3 md:bottom-4 md:left-60">
          <div className="mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-card/95 p-2 pl-4 shadow-lg backdrop-blur">
            <p className="min-w-0 flex-1 text-xs text-muted-foreground">Træk i bjælken over et kort for at flytte det. Øjet skjuler.</p>
            <Button icon={<RotateCcw size={14} />} onClick={dash.reset} aria-label="Standardopsætning">Standard</Button>
            <Button variant="primary" onClick={() => setEditing(false)}>Færdig</Button>
          </div>
        </div>
      </> : (
        <div className="mt-6 text-center">
          <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => { setEditing(true); window.scrollTo({ top: 0 }); }}>Tilpas forsiden</button>
        </div>
      )}
    </>
  );
}
