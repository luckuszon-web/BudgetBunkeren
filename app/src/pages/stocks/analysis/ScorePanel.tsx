import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { scoreLabel, totalScore, type AreaScore } from "@/features/stock-score";

const REC_TONE: Record<string, string> = { "Stærkt køb": "bg-success/15 text-success", "Køb": "bg-success/15 text-success", "Afvent": "bg-muted text-foreground", "Hold": "bg-muted text-foreground", "Reducér": "bg-warning/15 text-warning", "Sælg": "bg-destructive/15 text-destructive" };

/** Samlet pointmodel (100 point) med vægte, anbefaling og konflikter – så aktier kan sammenlignes. */
export function ScorePanel({ areas, recommendation, conflicts, confidence }: { areas: AreaScore[]; recommendation: string; conflicts: string[]; confidence: number }) {
  const total = totalScore(areas), l = scoreLabel(total);
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div><p className="text-xs text-muted-foreground">Samlet score</p><p className="font-display text-4xl font-semibold num">{total}<span className="text-base text-muted-foreground">/100</span></p><p className={`text-sm font-medium ${l.tone}`}>{l.label}</p></div>
        <div className="text-right"><p className="text-xs text-muted-foreground">Anbefaling</p><p className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-semibold ${REC_TONE[recommendation] ?? "bg-muted"}`}>{recommendation}</p><p className="mt-1 text-xs text-muted-foreground num">Sikkerhed {confidence}/10</p></div>
      </div>
      <ul className="mt-4 space-y-2">
        {areas.map((a) => (
          <li key={a.key}>
            <div className="flex justify-between text-sm"><span>{a.label} <span className="text-xs text-muted-foreground num">({Math.round(a.w * 100)} %)</span></span><span className="num">{a.score == null ? <span className="text-xs text-muted-foreground">mangler data</span> : <>{a.score}{a.data === "begrænset" && <span className="text-xs text-muted-foreground"> · tyndt grundlag</span>}</>}</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${a.score ?? 0}%` }} /></div>
          </li>
        ))}
      </ul>
      {conflicts.length > 0 && (
        <ul className="mt-4 space-y-1.5 rounded-xl bg-warning/10 p-3">
          {conflicts.map((c) => <li key={c} className="flex gap-2 text-sm"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-warning" aria-hidden />{c}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">85-100 meget attraktiv · 70-84 attraktiv · 55-69 neutral · 40-54 svag · under 40 meget svag. Illustrativ vægtning – en høj score er ikke automatisk et køb og ingen garanti for afkast.</p>
    </Card>
  );
}
