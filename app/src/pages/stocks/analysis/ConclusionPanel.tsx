import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { AiStock } from "@/services/schemas-stocks";

/** Hele AI-vurderingen, foldet sammen pr. emne (konklusion og købspunkt står allerede øverst). */
export function ConclusionPanel({ ai }: { ai: AiStock }) {
  const sec = (title: string, body: ReactNode, open = false) => (
    <details open={open} className="group border-t border-border first:border-0">
      <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm font-semibold">{title}<ChevronDown size={16} className="text-muted-foreground transition-transform group-open:rotate-180" /></summary>
      <div className="pb-3 text-sm text-muted-foreground">{body}</div>
    </details>
  );
  return (
    <Card title="Hele vurderingen">
      {sec("Største risici", <ol className="list-decimal space-y-1 pl-5">{ai.risks.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ol>, true)}
      {sec("Kort sigt (1-3 mdr.)", ai.shortTerm)}
      {sec("Lang sigt (6-12 mdr.)", ai.longTerm)}
      {sec("Teknisk vurdering", ai.technical)}
      {sec("Fundamental vurdering", ai.fundamental)}
      {sec("Hvor sikker er vurderingen", <><b className="text-foreground num">{ai.confidence.score}/10</b> – {ai.confidence.text}</>)}
      {ai.missing.length > 0 && sec("Data, der manglede", <ul className="list-disc pl-5">{ai.missing.map((m) => <li key={m}>{m}</li>)}</ul>)}
    </Card>
  );
}
