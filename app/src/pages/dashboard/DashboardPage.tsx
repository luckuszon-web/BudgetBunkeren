import { PageHeader } from "@/components/layout/PageHeader";
import { PeriodPicker } from "@/components/layout/PeriodPicker";
import { useMemo, useState, type ReactNode } from "react";
import { LayoutGrid } from "lucide-react";
import { useDashLayout, type DashCardId } from "@/features/dashboard-layout";
import { DashboardEditor } from "./DashboardEditor";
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
import { DonutCard } from "./DonutCard";
import { PaceCard } from "./PaceCard";
import { PaydayCard } from "./PaydayCard";
import { ReportCard } from "./ReportCard";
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
  const [editing, setEditing] = useState(false);
  if (!derived || !extra) return null;
  // Bredde på computer (3 kolonner); på mobil fylder alle kort hele bredden.
  const cards: Record<DashCardId, [string, ReactNode]> = {
    hero: ["lg:col-span-2", <HeroCard d={derived} />],
    score: ["", <ScoreCard score={extra.score} />],
    figures: ["lg:col-span-3", <KeyFiguresCard figures={extra.figures} />],
    incomeExpense: ["lg:col-span-3", <IncomeExpenseCard />],
    insights: ["lg:col-span-2", <InsightsCard insights={derived.insights} />],
    payday: ["", <PaydayCard />],
    pace: ["lg:col-span-2", <PaceCard />],
    forecast: ["", <ForecastCard f={derived.forecast} month={shiftMonth(currentMonth(), 1)} />],
    donut: ["", <DonutCard />],
    heatmap: ["", <SpendHeatmapCard />],
  };
  return (
    <>
      <PageHeader title="Overblik" subtitle={<SyncStatus />} action={
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Tilpas forsiden" aria-pressed={editing} onClick={() => setEditing((e) => !e)}
            className={`grid size-10 place-items-center rounded-lg border border-border ${editing ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent"}`}>
            <LayoutGrid size={18} />
          </button>
          <PeriodPicker />
        </div>} />
      {editing ? <DashboardEditor dash={dash} onDone={() => { setEditing(false); window.scrollTo({ top: 0 }); }} /> : <>
        <GettingStartedCard />
        <AlertBar />
        <ReportCard />
        <div className="grid gap-4 lg:grid-flow-dense lg:grid-cols-3">
          {dash.layout.order.filter((id) => !dash.layout.hidden.includes(id)).map((id) => (
            <div key={id} className={`min-w-0 empty:hidden ${cards[id][0]}`}>{cards[id][1]}</div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => { setEditing(true); window.scrollTo({ top: 0 }); }}>Tilpas forsiden</button>
        </div>
      </>}
    </>
  );
}
