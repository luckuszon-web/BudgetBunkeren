import { useState, type ReactNode } from "react";
import { ChevronDown, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { fmtUnit, lastPoint, periodLabel, yearChange, type Line } from "@/features/macro";
import { LEVEL_TEXT, levelOf, rangeStats, type KeyInfo } from "@/features/macro-key-info";
import { MacroChart } from "./MacroChart";

const SPANS = [[1, "1 år"], [3, "3 år"], [5, "5 år"]] as const;
const LEVEL_CLS = { high: "bg-warning/15 text-warning", low: "bg-warning/15 text-warning", normal: "bg-success/15 text-success" } as const;

function Fold({ title, icon, open: start, children }: { title: string; icon: ReactNode; open?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(!!start);
  return (
    <div className="rounded-xl border border-border">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 p-3 text-left text-sm font-semibold">
        {icon}<span className="flex-1">{title}</span><ChevronDown size={16} className={`text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && <div className="border-t border-border p-3 text-sm">{children}</div>}
    </div>
  );
}

/** Nærmere kig på ét nøgletal: stor graf med valg af periode, laveste/højeste, om tallet er ekstraordinært, og hvad man skal være obs på. */
export function FigureDialog({ title, lines, info, onClose, extra }: { title: string; lines: Line[]; info: KeyInfo; onClose: () => void; extra?: ReactNode }) {
  const [span, setSpan] = useState<number>(5);
  const main = lines[0]!, perYear = main.points[0]?.p[4] === "K" ? 4 : 12;
  const cut = (l: Line): Line => ({ ...l, points: l.points.slice(-(span * perYear + 1)) });
  const last = lastPoint(main.points), c = yearChange(main.points), lvl = levelOf(info, last?.v), st = rangeStats(cut(main).points);
  return (
    <Modal open title={title} onClose={onClose} footer={<Button onClick={onClose}>Luk</Button>}>
      <p className="flex flex-wrap items-baseline gap-2">
        <span className="font-display text-3xl font-semibold num">{last ? fmtUnit(last.v, main.unit) : "–"}</span>
        {c != null && <span className="text-sm text-muted-foreground num">{fmtUnit(c, main.unit === "pct" ? "pp" : main.unit, true)} på et år</span>}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {last && <span>{periodLabel(last.p)}</span>}
        {lvl && <span className={`rounded-full px-2 py-0.5 font-semibold ${LEVEL_CLS[lvl]}`}>{LEVEL_TEXT[lvl]}</span>}
        <span>Normalt: {info.normalText}</span>
      </p>
      {extra}
      <div role="radiogroup" aria-label="Periode" className="mt-3 flex gap-1.5">
        {SPANS.map(([n, t]) => <button key={n} type="button" role="radio" aria-checked={span === n} onClick={() => setSpan(n)}
          className={`rounded-full border px-3 py-1 text-sm ${span === n ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{t}</button>)}
      </div>
      <div className="mt-2"><MacroChart lines={lines.map(cut)} height={220} /></div>
      {st && <dl className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
        {([["Laveste", st.min], ["Gennemsnit", st.avg], ["Højeste", st.max]] as const).map(([k, v]) => <div key={k} className="rounded-lg bg-muted p-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold num">{fmtUnit(v, main.unit)}</dd></div>)}
      </dl>}
      <div className="mt-4 space-y-2">
        <Fold title="Hvad er det, og hvorfor betyder det noget?" icon={null} open><p>{info.what}</p><p className="mt-2">{info.why}</p></Fold>
        <Fold title="Hvis tallet er ekstraordinært højt" icon={<TrendingUp size={16} className="text-warning" aria-hidden />} open={lvl === "high"}><p>{info.high}</p></Fold>
        <Fold title="Hvis tallet er ekstraordinært lavt" icon={<TrendingDown size={16} className="text-warning" aria-hidden />} open={lvl === "low"}><p>{info.low}</p></Fold>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">"Normalt" er et groft leje ud fra de seneste årtiers danske tal – ikke en grænse.</p>
    </Modal>
  );
}
