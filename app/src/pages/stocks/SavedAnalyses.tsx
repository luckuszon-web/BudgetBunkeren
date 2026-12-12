import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useServices } from "@/features/services-context";
import { areaScores, scoreLabel, totalScore } from "@/features/stock-score";

/** "Dine analyser": gemte fulde analyser sorteret efter samlet score, så aktier kan sammenlignes. */
export function SavedAnalyses() {
  const { stockAnalysis } = useServices();
  const list = stockAnalysis.list().map((a) => ({ a, total: totalScore(areaScores(a.technical, a.ai)) })).sort((x, y) => y.total - x.total);
  if (!list.length) return null;
  return (
    <>
      <h2 className="mb-2 mt-6 text-base font-semibold">Dine analyser</h2>
      <Card className="!p-2">
        <ul className="divide-y divide-border">
          {list.map(({ a, total }) => { const l = scoreLabel(total); return (
            <li key={a.symbol}>
              <Link to="/aktier/analyse" search={{ s: a.symbol }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted/50">
                <span className="w-10 text-center font-display text-lg font-semibold num">{total}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{a.name}</span><span className="block text-xs text-muted-foreground"><span className={l.tone}>{l.label}</span> · {a.ai.recommendation} · {a.date}</span></span>
                <ChevronRight size={16} className="text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ); })}
        </ul>
      </Card>
    </>
  );
}
