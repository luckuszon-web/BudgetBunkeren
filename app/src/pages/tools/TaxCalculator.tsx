import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { calcTax, DEFAULT_TAX_RATES, netFromTaxCard } from "@/lib/finance-engine";
import { privateKey } from "@/lib/demo-mode";
import { NumberField, parseDa } from "./NumberField";

const KEY = "bb-tax-calc";
const DEFAULTS = { gross: "42000", pension: "4", kommune: String(DEFAULT_TAX_RATES.kommune).replace(".", ","), church: true, deductions: "", mode: "calc" as "calc" | "card", træk: "37", monthDed: "4500" };
type Form = typeof DEFAULTS;
const load = (): Form => { try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(privateKey(KEY)) ?? "{}") as Partial<Form>) }; } catch { return DEFAULTS; } };

/** Dansk skatteberegner: bruttoløn pr. måned → løn efter skat. Med egne fradrag – eller præcist ud fra skattekortet. Huskes på enheden. */
export function TaxCalculator() {
  const [f, setF] = useState<Form>(load);
  useEffect(() => { try { localStorage.setItem(privateKey(KEY), JSON.stringify(f)); } catch { /* ok */ } }, [f]);
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const input = { grossMonthly: parseDa(f.gross), pensionPct: parseDa(f.pension), church: f.church, rates: { kommune: parseDa(f.kommune) } };
  const r = useMemo(() => calcTax({ ...input, deductions: parseDa(f.deductions) }), [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const without = useMemo(() => calcTax(input), [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const card = useMemo(() => netFromTaxCard({ grossMonthly: parseDa(f.gross), pensionPct: parseDa(f.pension), trækPct: parseDa(f.træk), monthDeduction: parseDa(f.monthDed) }), [f]);
  const isCard = f.mode === "card", gain = r.netMonthly - without.netMonthly;
  const m = (v: number) => v / 12;
  const lines: [string, number][] = isCard
    ? [["Egen pension", card.pens], ["ATP", card.atp], ["AM-bidrag (8 %)", card.am], [`A-skat (${f.træk || 0} %)`, card.aTax]]
    : [["Egen pension", m(r.pens)], ["ATP", m(r.atp)], ["AM-bidrag (8 %)", m(r.am)], ["Bundskat", m(r.bund)],
      [f.church ? "Kommune- og kirkeskat" : "Kommuneskat", m(r.kom)], ...(r.mellem ? [["Mellemskat", m(r.mellem)] as [string, number]] : []), ...(r.top ? [["Topskat", m(r.top)] as [string, number]] : [])];
  return (
    <Card title="Løn efter skat">
      <div className="mb-3 flex rounded-xl bg-muted/60 p-1 text-sm" role="tablist" aria-label="Beregning">
        {([["calc", "Beregn"], ["card", "Fra mit skattekort"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={f.mode === k} onClick={() => set("mode")(k)}
            className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${f.mode === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{l}</button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <NumberField label="Bruttoløn pr. måned" value={f.gross} onChange={set("gross")} suffix="kr." />
        <NumberField label="Egen pension" value={f.pension} onChange={set("pension")} suffix="%" />
        {isCard ? <>
          <NumberField label="Trækprocent" value={f.træk} onChange={set("træk")} suffix="%" />
          <NumberField label="Fradrag pr. måned" value={f.monthDed} onChange={set("monthDed")} suffix="kr." />
        </> : <>
          <NumberField label="Kommuneskat" value={f.kommune} onChange={set("kommune")} suffix="%" />
          <NumberField label="Dine fradrag pr. år" value={f.deductions} onChange={set("deductions")} suffix="kr." />
        </>}
      </div>
      {isCard ? <p className="mt-2 text-xs text-muted-foreground">Find trækprocent og fradrag pr. måned på skat.dk → TastSelv → Skattekort. Fradraget dér indeholder allerede personfradrag og alle dine fradrag.</p>
        : <>
          <p className="mt-2 text-xs text-muted-foreground">Fradrag = fx kørsel (befordring), fagforening, a-kasse, renter af lån, servicefradrag. Find dem på din forskudsopgørelse – eller brug værktøjet "Penge tilbage fra Skat".</p>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.church} onChange={(e) => set("church")(e.target.checked)} className="h-4 w-4" /> Medlem af folkekirken
          </label>
        </>}
      <div className="mt-4 rounded-xl bg-accent p-4">
        <p className="text-sm text-muted-foreground">Udbetalt pr. måned (ca.)</p>
        <p className="text-3xl font-semibold num text-primary"><Money value={isCard ? card.netMonthly : r.netMonthly} /></p>
        <p className="mt-1 text-xs text-muted-foreground">
          {isCard ? <><Money value={card.netMonthly * 12} /> om året · beregnet som din arbejdsgiver gør</>
            : <><Money value={r.net} /> om året · skat i alt <Money value={m(r.totalTax)} /> pr. md. · af de næste 100 kr. får du ca. {Math.round(100 - r.marginal * 100)} kr.</>}
        </p>
        {!isCard && gain >= 1 && <p className="mt-1 text-xs font-medium text-success">Dine fradrag giver dig ca. <Money value={gain} /> mere om måneden.</p>}
      </div>
      <dl className="mt-3 space-y-1 text-sm">
        {lines.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="num"><Money value={-v} signed /></dd></div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">{isCard ? "Gælder lønmodtagere med hovedkort." : "Et skøn med 2026-satser. Ret kommuneskatten til din kommune."} Tallene huskes på denne enhed.</p>
    </Card>
  );
}
