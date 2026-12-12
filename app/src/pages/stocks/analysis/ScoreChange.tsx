import type { scoreDiff } from "@/features/stock-score";

/** Efter en ny vurdering: hvad har flyttet sig siden sidst (samlet score, anbefaling og områder). */
export function ScoreChange({ d }: { d: ReturnType<typeof scoreDiff> }) {
  const delta = d.to - d.from;
  return (
    <p className="rounded-xl bg-muted/50 p-3 text-sm" role="status">
      Siden vurderingen {d.date}: samlet score <b className="num">{d.from} → {d.to}</b>{" "}
      <span className={delta > 0 ? "text-success" : delta < 0 ? "text-destructive" : "text-muted-foreground"}>({delta > 0 ? "+" : delta < 0 ? "−" : "±"}{Math.abs(delta)})</span>
      {d.recFrom !== d.recTo && <> · anbefaling {d.recFrom} → <b>{d.recTo}</b></>}
      {!!d.areas.length && <span className="block text-xs text-muted-foreground">{d.areas.map((a) => `${a.label} ${a.from} → ${a.to}`).join(" · ")}</span>}
    </p>
  );
}
