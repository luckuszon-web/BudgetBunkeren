import { AlertTriangle, ChevronDown, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { scoreLabel, totalScore, type AreaScore } from "@/features/stock-score";
import { fmtPrice } from "@/features/stock-view";
import type { AiStock } from "@/services/schemas-stocks";

const REC_TONE: Record<string, string> = { "Stærkt køb": "bg-success/15 text-success ring-success/30", "Køb": "bg-success/15 text-success ring-success/30", "Afvent": "bg-muted text-foreground ring-border", "Hold": "bg-muted text-foreground ring-border", "Reducér": "bg-warning/15 text-warning ring-warning/30", "Sælg": "bg-destructive/15 text-destructive ring-destructive/30" };

/** Toppen af en AI-vurdering: samlet score som ring, anbefaling, kort konklusion, købspunkt, konflikter – og "Lav ny vurdering". */
export function VerdictCard({ ai, areas, conflicts, currency, savedText, disabled, onRun }: { ai: AiStock; areas: AreaScore[]; conflicts: string[]; currency: string; savedText: string; disabled: boolean; onRun: () => void }) {
  const total = totalScore(areas), l = scoreLabel(total), z = ai.buyZone;
  const zone = z.low > 0 && z.high > 0 ? `${fmtPrice(Math.min(z.low, z.high))}–${fmtPrice(Math.max(z.low, z.high), currency)}` : null;
  return (
    <Card>
      <div className="flex items-center gap-4">
        <ScoreRing score={total} size={96} word={l.label.toLowerCase()} label="Samlet score" tone={total >= 70 ? "good" : total >= 55 ? "warn" : "bad"} />
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Samlet score</p>
          <p className={`mt-1 inline-block rounded-full px-3.5 py-1 text-base font-semibold ring-1 ${REC_TONE[ai.recommendation] ?? "bg-muted ring-border"}`}>{ai.recommendation}</p>
          <p className="mt-1.5 text-xs text-muted-foreground num">Sikkerhed {ai.confidence.score}/10</p>
        </div>
      </div>
      {ai.summary && <p className="mt-4 text-[15px] leading-relaxed">{ai.summary}</p>}
      {zone && (
        <div className="mt-3 flex items-start gap-3 rounded-xl bg-primary/10 p-3">
          <Target size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0"><p className="text-xs text-muted-foreground">Muligt købspunkt</p><p className="font-display text-lg font-semibold num">{zone}</p>{z.text && <p className="mt-0.5 text-xs text-muted-foreground">{z.text}</p>}</div>
        </div>
      )}
      {conflicts.length > 0 && (
        <ul className="mt-3 space-y-1.5 rounded-xl bg-warning/10 p-3">
          {conflicts.map((c) => <li key={c} className="flex gap-2 text-sm"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-warning" aria-hidden />{c}</li>)}
        </ul>
      )}
      <details className="group mt-3 rounded-xl border border-border">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-sm font-medium">Sådan er scoren regnet<ChevronDown size={16} className="transition-transform group-open:rotate-180" /></summary>
        <ul className="space-y-2 px-3 pb-3">
          {areas.map((a) => (
            <li key={a.key}>
              <div className="flex justify-between text-sm"><span>{a.label} <span className="text-xs text-muted-foreground num">({Math.round(a.w * 100)} %)</span></span><span className="num">{a.score == null ? <span className="text-xs text-muted-foreground">mangler data</span> : <>{a.score}{a.data === "begrænset" && <span className="text-xs text-muted-foreground"> · tyndt grundlag</span>}</>}</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="bb-grow-x h-1.5 rounded-full bg-primary" style={{ width: `${a.score ?? 0}%` }} /></div>
            </li>
          ))}
          <li className="pt-1 text-xs text-muted-foreground">85-100 meget attraktiv · 70-84 attraktiv · 55-69 neutral · 40-54 svag · under 40 meget svag. En høj score er ikke automatisk et køb.</li>
        </ul>
      </details>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <span className="text-xs text-muted-foreground">{savedText}</span>
        <Button icon={<Sparkles size={15} />} onClick={onRun} disabled={disabled}>Lav ny vurdering</Button>
      </div>
    </Card>
  );
}
