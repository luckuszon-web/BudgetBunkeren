import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CHAIN } from "@/features/macro-chain";
import type { Line } from "@/features/macro";
import { MacroChart } from "./MacroChart";

/** Kæden fra Nationalbanken ud i økonomien. Hvert led viser status; tryk for forklaring og grafer. */
export function MacroChain({ lines }: { lines: Record<string, Line> }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="relative space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-0.5 before:bg-border" aria-label="Kæden">
      {CHAIN.map((s, i) => {
        const isOpen = open === s.id;
        return (
          <li key={s.id} className="relative pl-10">
            <span aria-hidden className={`absolute top-3 left-0 grid size-8 place-items-center rounded-full border-2 text-xs font-semibold ${s.id === "stress" ? "border-warning bg-card text-warning" : "border-primary bg-card text-primary"}`}>{s.id === "stress" ? "!" : i + 1}</span>
            <div className="rounded-2xl border border-border bg-card">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)} className="flex w-full items-start gap-2 p-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{s.title.replace(/^\d\. /, "")}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{s.status(lines)}</span>
                </span>
                <ChevronDown size={18} className={`mt-0.5 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="space-y-4 border-t border-border p-3">
                  <p className="text-sm">{s.lead}</p>
                  {s.charts.map((ids) => <MacroChart key={ids.join()} lines={ids.map((id) => lines[id]!).filter(Boolean)} />)}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
