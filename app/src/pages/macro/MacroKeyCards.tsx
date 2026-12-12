import { useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { KEY_INFO, levelOf } from "@/features/macro-key-info";
import { FigureDialog } from "./FigureDialog";
import { fmtUnit, KEY_FIGURES, lastPoint, periodLabel, yearChange, type Line } from "@/features/macro";
import { Spark } from "./MacroChart";

const SHORT: Record<(typeof KEY_FIGURES)[number], string> = {
  policy: "Styrerente", cpi: "Inflation", realPolicy: "Realrente", mortFix: "Fast boliglån", houseKbh: "Boligpriser Kbh.", unemp: "Ledighed",
};

/** De vigtigste tal som kort: værdi, ændring på et år og en lille graf. Tryk = stor graf og forklaring. */
export function MacroKeyCards({ lines }: { lines: Record<string, Line> }) {
  const [open, setOpen] = useState<(typeof KEY_FIGURES)[number] | null>(null);
  return (
    <>
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3" aria-label="Nøgletal">
      {KEY_FIGURES.map((id) => {
        const l = lines[id]!, last = lastPoint(l.points), c = yearChange(l.points);
        const Icon = c == null || Math.abs(c) < 0.05 ? ArrowRight : c > 0 ? ArrowUpRight : ArrowDownRight;
        return (
          <li key={id} className="min-w-0">
            <button type="button" onClick={() => setOpen(id)} aria-label={`${SHORT[id]} – se graf og forklaring`} className="block h-full w-full rounded-2xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/40">
            <p className="flex items-center gap-1 text-xs text-muted-foreground"><span className="truncate">{SHORT[id]}</span>{levelOf(KEY_INFO[id]!, last?.v) !== "normal" && last && <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-label="ekstraordinært" />}<ChevronRight size={12} className="ml-auto shrink-0" aria-hidden /></p>
            <p className="text-2xl font-semibold num">{last ? fmtUnit(last.v, l.unit) : "–"}</p>
            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
              <Icon size={14} className="shrink-0" aria-hidden />
              {c == null ? "" : `${fmtUnit(c, l.unit === "pct" ? "pp" : l.unit, true)} på et år`}
            </p>
            <Spark line={l} />
            {last && <p className="text-[11px] text-muted-foreground">{periodLabel(last.p)}{id === "houseKbh" ? " · lejligheder, år/år" : ""}</p>}
            </button>
          </li>
        );
      })}
    </ul>
    {open && <FigureDialog title={lines[open]!.name} lines={[lines[open]!]} info={KEY_INFO[open]!} onClose={() => setOpen(null)} />}
    </>
  );
}
