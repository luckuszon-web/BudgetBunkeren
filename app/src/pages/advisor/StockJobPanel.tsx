import { Sparkles } from "lucide-react";
import { BusyPanel } from "@/components/ui/BusyPanel";
import { Button } from "@/components/ui/Button";
import type { StockJob } from "@/features/advisor-chat";

/** I chatten: tilbud om at AI-vurdere aktier med høj teknisk score uden frisk vurdering – og fremgang mens det sker. */
export function StockJobPanel({ pending, job, disabled, onRun }: { pending: { symbol: string; name: string }[]; job: StockJob | null; disabled: boolean; onRun: () => void }) {
  if (job) return (
    <BusyPanel key={job.done} title={`AI vurderer ${job.current ?? ""} (${job.done + 1} af ${job.symbols.length})`} progress={job.done / job.symbols.length}
      steps={[[0, "Henter kurser, regnskab og nyheder"], [10, "AI læser tallene"], [40, "AI skriver vurderingen"]]} note="Hver aktie tager typisk 30–60 sekunder." />
  );
  if (!pending.length) return null;
  return (
    <div className="justify-self-start rounded-2xl border border-primary/40 bg-primary/5 p-3 text-sm">
      <p className="mb-2">{pending.length === 1 ? "1 aktie" : `${pending.length} aktier`} med teknisk score over 85 mangler en frisk AI-vurdering: <b>{pending.map((p) => p.name).join(", ")}</b>.</p>
      <Button variant="primary" icon={<Sparkles size={16} />} disabled={disabled} onClick={onRun}>
        Lav AI-vurdering ({pending.length === 1 ? "ca. 1 min." : `ca. ${pending.length} min.`})
      </Button>
    </div>
  );
}
