import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { MacroSummary, Tone } from "@/features/macro-summary";

const DOT: Record<Tone, string> = { good: "bg-success", mixed: "bg-warning", bad: "bg-destructive" };
const WORD: Record<Tone, string> = { good: "godt", mixed: "blandet", bad: "under pres" };

/** "Sådan går det" – samlet vurdering øverst på Samfundsøkonomi. */
export function MacroSummaryCard({ s }: { s: MacroSummary }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Sådan går det" className="mb-4 rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">Sådan går det lige nu</p>
      <h2 className="mt-0.5 flex items-center gap-2 text-lg font-semibold">
        <i className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${DOT[s.tone]}`} aria-hidden />{s.headline}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Områder">
        {s.points.map((p) => (
          <li key={p.id} className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs">
            <i className={`inline-block h-2 w-2 rounded-full ${DOT[p.tone]}`} aria-hidden />{p.label}<span className="sr-only">: {WORD[p.tone]}</span>
          </li>
        ))}
      </ul>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
        {open ? "Skjul forklaring" : "Se hvorfor"}<ChevronDown size={14} className={open ? "rotate-180" : ""} aria-hidden />
      </button>
      {open && (
        <ul className="mt-2 space-y-2">
          {s.points.map((p) => (
            <li key={p.id} className="flex gap-2 text-sm">
              <i className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${DOT[p.tone]}`} aria-hidden />
              <span><b className="font-medium">{p.label}:</b> <span className="text-muted-foreground">{p.text}</span></span>
            </li>
          ))}
          <li className="text-xs text-muted-foreground">Vurderingen laves ud fra faste pejlemærker (fx inflationsmålet på 2 %) – ikke af AI og ikke en prognose.</li>
        </ul>
      )}
    </section>
  );
}
