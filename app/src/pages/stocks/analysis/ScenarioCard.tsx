import { Card } from "@/components/ui/Card";
import { fmtPct, fmtPrice } from "@/features/stock-view";
import type { AiStock } from "@/services/schemas-stocks";

const ROWS = [
  { k: "bull", label: "Godt scenarie", bar: "bg-success" },
  { k: "base", label: "Basis", bar: "bg-primary" },
  { k: "bear", label: "Dårligt scenarie", bar: "bg-destructive" },
] as const;

/** Investeringscasen: tese, tre kursscenarier om 12 mdr., katalysatorer og hvad der ville ændre vurderingen. */
export function ScenarioCard({ ai, price, currency }: { ai: AiStock; price: number; currency: string }) {
  const s = ai.scenarios;
  if (!ai.thesis && !s && !ai.catalysts.length && !ai.changeMind.length) return null;
  const mid = (x: { low: number; high: number }) => (x.low + x.high) / 2;
  const expected = s && s.bear.prob + s.base.prob + s.bull.prob > 0 ? ROWS.reduce((a, r) => a + mid(s[r.k]) * s[r.k].prob, 0) / ROWS.reduce((a, r) => a + s[r.k].prob, 0) : null;
  return (
    <Card title="Investeringscasen">
      {ai.thesis && <p className="text-[15px] leading-relaxed">{ai.thesis}</p>}
      {s && (
        <>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Kursen om ca. 12 måneder</h3>
          <ul className="space-y-3">
            {ROWS.map((r) => { const x = s[r.k]; if (!(x.low > 0 && x.high > 0)) return null; const lo = Math.min(x.low, x.high), hi = Math.max(x.low, x.high); return (
              <li key={r.k}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{r.label} <span className="text-xs text-muted-foreground num">· {x.prob} %</span></span>
                  <span className="num">{fmtPrice(lo)}–{fmtPrice(hi, currency)} <span className="text-xs text-muted-foreground">({fmtPct(mid(x) / price - 1)})</span></span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-muted"><div className={`bb-grow-x h-1.5 rounded-full ${r.bar}`} style={{ width: `${Math.max(4, x.prob)}%` }} /></div>
                {x.text && <p className="mt-1 text-xs text-muted-foreground">{x.text}</p>}
              </li>
            ); })}
          </ul>
          {expected != null && <p className="mt-3 text-sm text-muted-foreground">Vægtet efter sandsynlighed: ca. <b className="text-foreground num">{fmtPrice(expected, currency)}</b> ({fmtPct(expected / price - 1)} fra i dag).</p>}
        </>
      )}
      {ai.catalysts.length > 0 && (<><h3 className="mb-1 mt-4 text-sm font-semibold">Hvad kan flytte kursen</h3><ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{ai.catalysts.map((c) => <li key={c}>{c}</li>)}</ul></>)}
      {ai.changeMind.length > 0 && (<><h3 className="mb-1 mt-4 text-sm font-semibold">Det ville ændre vurderingen</h3><ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{ai.changeMind.map((c) => <li key={c}>{c}</li>)}</ul></>)}
      <p className="mt-3 text-xs text-muted-foreground">Scenarierne er AI'ens skøn ud fra de viste tal – ikke en prognose eller garanti.</p>
    </Card>
  );
}
