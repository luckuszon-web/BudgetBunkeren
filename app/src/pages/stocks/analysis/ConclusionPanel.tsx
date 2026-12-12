import { Card } from "@/components/ui/Card";
import { fmtPrice } from "@/features/stock-view";
import type { AiStock } from "@/services/schemas-stocks";

/** 6. Endelig konklusion (A-H) fra AI-vurderingen. */
export function ConclusionPanel({ ai, currency, date }: { ai: AiStock; currency: string; date: string }) {
  const z = ai.buyZone, zone = z.low > 0 && z.high > 0 ? `${fmtPrice(Math.min(z.low, z.high))}–${fmtPrice(Math.max(z.low, z.high), currency)}` : "Intet bud";
  const sec = (k: string, title: string, body: React.ReactNode) => <section className="border-t border-border pt-3 first:border-0 first:pt-0"><h3 className="text-sm font-semibold"><span className="text-muted-foreground">{k}.</span> {title}</h3><div className="mt-1 text-sm text-muted-foreground">{body}</div></section>;
  return (
    <Card title="Konklusion" action={<span className="text-xs text-muted-foreground num">{date}</span>}>
      {ai.summary && <p className="mb-3 text-sm">{ai.summary}</p>}
      <div className="space-y-3">
        {sec("A", "Samlet anbefaling", <b className="text-foreground">{ai.recommendation}</b>)}
        {sec("B", "Teknisk vurdering", ai.technical)}
        {sec("C", "Fundamental vurdering", ai.fundamental)}
        {sec("D", "Kortsigtet potentiale (1-3 mdr.)", ai.shortTerm)}
        {sec("E", "Langsigtet potentiale (6-12 mdr.)", ai.longTerm)}
        {sec("F", "Største risici", <ol className="list-decimal space-y-1 pl-5">{ai.risks.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ol>)}
        {sec("G", "Muligt købspunkt", <><b className="text-foreground num">{zone}</b><p>{z.text}</p></>)}
        {sec("H", "Konfidensniveau", <><b className="text-foreground num">{ai.confidence.score}/10</b><p>{ai.confidence.text}</p></>)}
      </div>
      {ai.missing.length > 0 && <div className="mt-4 rounded-xl bg-muted/50 p-3 text-sm"><p className="font-medium">Data, der manglede</p><ul className="mt-1 list-disc pl-5 text-muted-foreground">{ai.missing.map((m) => <li key={m}>{m}</li>)}</ul></div>}
    </Card>
  );
}
