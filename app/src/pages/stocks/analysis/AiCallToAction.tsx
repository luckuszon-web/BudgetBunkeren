import { Sparkles } from "lucide-react";
import { BusyPanel } from "@/components/ui/BusyPanel";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { scoreLabel } from "@/features/stock-score";

const STEPS = [[0, "Samler kurs, indikatorer og regnskab"], [5, "Læser nyheder og markedstal"], [18, "Vurderer regnskab, marked og værdi"], [45, "Skriver konklusion, risici og købspunkt"], [75, "Foreslår alarmer"]] as const;

/** Før AI-vurderingen: teknisk score + knap. Mens AI arbejder: trin og tid, så man kan se, at der sker noget. */
export function AiCallToAction({ busy, techScore, hasAi, savedText, disabled, onRun }: { busy: boolean; techScore: number; hasAi: boolean; savedText?: string; disabled: boolean; onRun: () => void }) {
  if (busy) return <BusyPanel title="AI laver den samlede vurdering …" steps={STEPS} note="Tager typisk ½–1½ minut. Du kan godt kigge på resten af siden imens." />;
  if (hasAi) return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button icon={<Sparkles size={16} />} onClick={onRun} disabled={disabled}>Lav ny vurdering</Button>
      {savedText && <span className="text-xs text-muted-foreground">{savedText}</span>}
    </div>
  );
  const l = scoreLabel(techScore);
  return (
    <Card>
      <div className="flex items-center gap-4">
        <ScoreRing score={techScore} size={84} word="teknisk" tone={techScore >= 60 ? "good" : techScore >= 40 ? "warn" : "bad"} />
        <div className="min-w-0">
          <p className="text-sm font-semibold">Teknisk score <span className={l.tone}>– {l.label.toLowerCase()}</span></p>
          <p className="mt-1 text-sm text-muted-foreground">Den samlede vurdering lægger regnskab, nyheder, marked og værdiansættelse til – med point, anbefaling, købspunkt, risici og forslag til alarmer.</p>
        </div>
      </div>
      <Button variant="primary" className="mt-4 w-full" icon={<Sparkles size={16} />} onClick={onRun} disabled={disabled}>Lav samlet vurdering</Button>
      <p className="mt-2 text-xs text-muted-foreground">AI'en får kun offentlige tal om aktien og markedet (og niveauerne på dine alarmer for aktien) – ingen af dine økonomiske data. Tager typisk ½–1½ minut.</p>
    </Card>
  );
}
