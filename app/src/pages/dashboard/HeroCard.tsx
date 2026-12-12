import { useMemo, useState } from "react";
import { ChevronDown, Wallet } from "lucide-react";
import { heroDetails, periodDetails, type PeriodKey } from "@/features/hero-details";
import { todayIso } from "@/lib/today";
import { HeroDetail, Parts, type HeroKey } from "./HeroDetail";
import { Money } from "@/components/ui/Money";
import { CountMoney } from "@/components/ui/CountUp";
import type { FinanceDerived } from "@/features/finance-selectors";

/** Disponibelt beløb og dagsbudget i den igangværende måned – ellers periodens resultat. */
export function HeroCard({ d }: { d: FinanceDerived }) {
  const a = d.available;
  const [open, setOpen] = useState<HeroKey | null>(null);
  const details = useMemo(() => (open ? heroDetails(d, todayIso()) : null), [d, open]);
  if (!a) return <PeriodResult d={d} />;
  const used = a.expectedIncome ? (a.spent + a.upcoming + a.saved) / a.expectedIncome : 0;
  return (
    <section className="bb-hero relative overflow-hidden rounded-2xl p-5 text-primary-foreground md:p-6" aria-label="Disponibelt beløb">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider opacity-80"><Wallet size={16} /> Til rådighed resten af måneden</div>
      <p className="mt-1 font-display text-[2.6rem] leading-tight font-semibold tracking-tight num md:text-6xl"><CountMoney value={a.available} /></p>
      <p className="mt-1 text-sm opacity-90">
        {a.available > 0 ? <>Det svarer til <b className="num"><Money value={a.perDay} /></b> pr. dag i {a.daysLeft} dage.</> : "Du har brugt mere end forventet denne måned."}
      </p>
      <div className="mt-4 h-2 rounded-full bg-primary-foreground/25" role="progressbar" aria-label="Andel af indkomsten, der er brugt eller bundet"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(used * 100)}>
        <div className={`bb-grow-x h-full rounded-full ${used > 1 ? "bg-destructive" : "bg-primary-foreground"}`} style={{ width: `${Math.min(100, used * 100)}%` }} />
      </div>
      <p className="mt-1 text-xs opacity-80">{Math.round(used * 100)} % af den forventede indkomst er brugt, bundet eller sat til side.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {([["income", "Forventet indkomst", a.expectedIncome], ["upcoming", "Faste regninger på vej", a.upcoming], ["spent", "Brugt", a.spent], ["saved", "Sat til side", a.saved]] as const).map(([k, l, v]) => (
          <div key={k} className="min-w-0">
            <button type="button" aria-expanded={open === k} aria-controls="hero-detalje" onClick={() => setOpen(open === k ? null : k)}
              className={`w-full rounded-xl px-3 py-2 text-left transition-colors ${open === k ? "bg-primary-foreground/25" : "bg-primary-foreground/10 hover:bg-primary-foreground/15"}`}>
              <span className="flex items-center justify-between gap-1 text-xs opacity-80"><span className="truncate">{l}</span><ChevronDown size={14} className={`shrink-0 transition-transform ${open === k ? "rotate-180" : ""}`} /></span>
              <span className="block font-medium num"><Money value={v} /></span>
            </button>
          </div>
        ))}
      </div>
      {open && details && <div id="hero-detalje" role="region" aria-label="Detaljer" className="mt-3 rounded-xl bg-primary-foreground/10 p-2"><HeroDetail k={open} d={details} /></div>}
      {a.incomeMissing > 0 && <p className="mt-3 text-xs opacity-80">Der mangler endnu <Money value={a.incomeMissing} /> i indkomst i forhold til dit snit.</p>}
    </section>
  );
}

const PERIOD_LABELS = [["inc", "Indtægter"], ["out", "Udgifter"], ["saved", "Sat til side"], ["oneoff", "Engangskøb"]] as const;
const EMPTY: Record<PeriodKey, string> = { inc: "Ingen indtægter i perioden.", out: "Intet brugt i perioden.", saved: "Intet sat til side i perioden.", oneoff: "Ingen engangskøb i perioden." };

/** Afsluttet periode: resultatet, og hvert af de fire tal kan foldes ud pr. kategori. */
function PeriodResult({ d }: { d: FinanceDerived }) {
  const t = d.periodTotals;
  const [open, setOpen] = useState<PeriodKey | null>(null);
  const parts = useMemo(() => (open ? periodDetails(d.periodCalc, d.classifier)[open] : []), [d, open]);
  return (
    <section className="bb-hero relative overflow-hidden rounded-2xl p-5 text-primary-foreground md:p-6" aria-label="Periodens resultat">
      <p className="text-xs font-medium uppercase tracking-wider opacity-80">Periodens resultat</p>
      <p className="mt-1 font-display text-[2.6rem] leading-tight font-semibold tracking-tight num md:text-5xl"><CountMoney value={t.inc - t.out - t.saved} signed /></p>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {PERIOD_LABELS.map(([k, l]) => (
          <div key={k} className="min-w-0">
            <button type="button" aria-expanded={open === k} aria-controls="periode-detalje" onClick={() => setOpen(open === k ? null : k)}
              className={`w-full rounded-xl px-3 py-2 text-left transition-colors ${open === k ? "bg-primary-foreground/25" : "bg-primary-foreground/10 hover:bg-primary-foreground/15"}`}>
              <span className="flex items-center justify-between gap-1 text-xs opacity-80"><span className="truncate">{l}</span><ChevronDown size={14} className={`shrink-0 transition-transform ${open === k ? "rotate-180" : ""}`} /></span>
              <span className="block font-medium num"><Money value={t[k]} /></span>
            </button>
          </div>
        ))}
      </div>
      {open && <div id="periode-detalje" role="region" aria-label="Detaljer" className="mt-3 rounded-xl bg-primary-foreground/10 p-2">
        <p className="mb-1 px-2 text-xs font-medium opacity-80">{PERIOD_LABELS.find(([k]) => k === open)![1]} pr. kategori – tryk for posteringerne</p>
        <Parts key={open} parts={parts} empty={EMPTY[open]} />
      </div>}
    </section>
  );
}
