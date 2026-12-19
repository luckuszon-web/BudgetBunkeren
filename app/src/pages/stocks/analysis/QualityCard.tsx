import { Check, HelpCircle, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { FScoreItem, Quality } from "@/features/stock-quality";
import { fmtPct, toneOf } from "@/features/stock-view";
import { StatBox } from "./StatBox";

const share = (v: number | null) => (v == null ? "–" : fmtPct(v).replace(/^\+/, ""));
const year = (d: string) => (d.slice(5, 7) === "12" ? d.slice(0, 4) : `${d.slice(5, 7)}/${d.slice(2, 4)}`);

/** Kvalitet (marginer, ROE/ROIC), aktionærafkast (udbytte og tilbagekøb) og Piotroski F-score. */
export function QualityCard({ q, fscore }: { q: Quality; fscore: { score: number; max: number; items: FScoreItem[] } | null }) {
  const ys = q.years.slice(-4);
  return (
    <Card title="Kvalitet og aktionærafkast" action={fscore ? <span className="text-sm font-semibold num">F-score {fscore.score}/{fscore.max}</span> : undefined}>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <StatBox label="Bruttomargin" value={share(q.grossMargin)} hint="bruttoavance ÷ omsætning" />
        <StatBox label="ROIC" value={share(q.roic)} tone={toneOf(q.roic)} hint="afkast på investeret kapital – over 10-12 % er stærkt" />
        <StatBox label="ROE" value={share(q.roe)} tone={toneOf(q.roe)} hint="overskud ÷ egenkapital" />
        <StatBox label="Rentedækning" value={q.interestCover == null ? "–" : `${q.interestCover.toLocaleString("da-DK", { maximumFractionDigits: 1 })}x`} hint="EBIT ÷ renteudgifter – over 5x er trygt" />
        <StatBox label="Forskning" value={share(q.rndShare)} hint="af omsætningen" />
        <StatBox label="Investeringer" value={share(q.capexShare)} hint="af omsætningen" />
      </dl>
      {ys.some((y) => y.roic != null || y.grossMargin != null) && (
        <div className="-mx-1 mt-3 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-xs sm:text-sm">
            <thead><tr className="text-xs text-muted-foreground"><th className="px-1 py-1 text-left font-normal">Udvikling</th>{ys.map((y) => <th key={y.date} className="px-1 py-1 text-right font-normal num">{year(y.date)}</th>)}</tr></thead>
            <tbody>
              {([["Bruttomargin", "grossMargin"], ["ROIC", "roic"], ["ROE", "roe"]] as const).map(([k, f]) => (
                <tr key={k} className="border-t border-border"><td className="px-1 py-1 text-muted-foreground">{k}</td>{ys.map((y) => <td key={y.date} className="px-1 py-1 text-right num">{share(y[f])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h3 className="mb-2 mt-4 text-sm font-semibold">Til aktionærerne</h3>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <StatBox label="Udbytteafkast" value={share(q.divYield)} hint={q.divYears ? `udbytte i ${q.divYears} af de seneste år` : "intet udbytte i historikken"} />
        <StatBox label="Udbytteandel" value={share(q.payout)} hint="af overskuddet – over 100 % kan ikke holdes" />
        <StatBox label="Tilbagekøb" value={share(q.buybackYield)} hint="af markedsværdien, seneste år" />
        <StatBox label="Samlet aktionærafkast" value={share(q.shareholderYield)} hint="udbytte + tilbagekøb" />
        <StatBox label="Antal aktier pr. år" value={fmtPct(q.shareChange)} tone={toneOf(q.shareChange == null ? null : -q.shareChange)} hint="minus = tilbagekøb, plus = udvanding" />
        <StatBox label="Vækst i frit cash flow" value={fmtPct(q.fcfGrowth)} tone={toneOf(q.fcfGrowth)} hint="pr. år" />
      </dl>
      {fscore && (
        <details className="group mt-4 rounded-xl border border-border">
          <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-medium">Piotroski F-score: {fscore.score} af {fscore.max} tjek bestået</summary>
          <ul className="space-y-1.5 px-3 pb-3 text-sm">
            {fscore.items.map((i) => (
              <li key={i.label} className="flex items-start gap-2">
                {i.ok == null ? <HelpCircle size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-label="ukendt" /> : i.ok ? <Check size={16} className="mt-0.5 shrink-0 text-success" aria-label="ja" /> : <X size={16} className="mt-0.5 shrink-0 text-destructive" aria-label="nej" />}
                <span className={i.ok == null ? "text-muted-foreground" : ""}>{i.label}</span>
              </li>
            ))}
            <li className="pt-1 text-xs text-muted-foreground">Seneste regnskabsår mod året før. 7-9 = økonomien bliver stærkere, 0-3 = svagere.</li>
          </ul>
        </details>
      )}
    </Card>
  );
}
