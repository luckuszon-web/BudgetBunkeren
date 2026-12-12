import { scoreLabel } from "@/features/stock-score";
import type { ListScore } from "@/features/stock-ranking";

/** Lille score-mærke i aktielisten: samlet score (fuld analyse) eller teknisk score (kun kursen). */
export function ScoreBadge({ s }: { s: ListScore }) {
  const l = scoreLabel(s.value), full = s.kind === "samlet";
  return (
    <span className={`flex w-11 shrink-0 flex-col items-center rounded-xl py-1 ${full ? "bg-primary/15" : "bg-muted"}`}
      title={full ? `Samlet score ${s.value}/100 (${l.label}) – fuld analyse ${s.date ?? ""}` : `Teknisk score ${s.value}/100 – kun ud fra kursen`}>
      <span className={`text-sm font-semibold leading-tight num ${full ? l.tone : "text-foreground"}`}>{s.value}</span>
      <span className="text-[9px] uppercase tracking-wide text-muted-foreground">{full ? "samlet" : "teknisk"}</span>
    </span>
  );
}
