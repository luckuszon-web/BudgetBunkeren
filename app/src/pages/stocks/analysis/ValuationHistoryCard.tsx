import { Card } from "@/components/ui/Card";
import { fmtBig, fmtX } from "@/features/stock-fundamentals";
import { DCF, type HistValRow, type ReverseDcf } from "@/features/stock-quality";
import { fmtPct, fmtPrice } from "@/features/stock-view";

const year = (d: string) => (d.slice(5, 7) === "12" ? d.slice(0, 4) : `${d.slice(5, 7)}/${d.slice(2, 4)}`);

/** Dagens værdiansættelse mod aktiens eget leje + omvendt DCF ("hvilken vækst er der betalt for?"). */
export function ValuationHistoryCard({ hist, dcf, pe, ps, currency, finCurrency }: {
  hist: { rows: HistValRow[]; avgPe: number | null; avgPs: number | null } | null; dcf: ReverseDcf | null;
  pe: number | null; ps: number | null; currency: string; finCurrency: string;
}) {
  const g = dcf?.impliedGrowth;
  return (
    <Card title="Er aktien dyr? – historik og forventninger">
      {hist && (
        <>
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full whitespace-nowrap text-xs sm:text-sm">
              <thead><tr className="text-xs text-muted-foreground"><th className="px-1 py-1 text-left font-normal" />{hist.rows.slice(-4).map((r) => <th key={r.date} className="px-1 py-1 text-right font-normal num">{year(r.date)}</th>)}<th className="px-1 py-1 text-right font-semibold text-foreground">Nu</th></tr></thead>
              <tbody>
                <tr className="border-t border-border"><td className="px-1 py-1 text-muted-foreground">P/E</td>{hist.rows.slice(-4).map((r) => <td key={r.date} className="px-1 py-1 text-right num">{fmtX(r.pe)}</td>)}<td className="px-1 py-1 text-right font-semibold num">{fmtX(pe)}</td></tr>
                <tr className="border-t border-border"><td className="px-1 py-1 text-muted-foreground">P/S</td>{hist.rows.slice(-4).map((r) => <td key={r.date} className="px-1 py-1 text-right num">{fmtX(r.ps)}</td>)}<td className="px-1 py-1 text-right font-semibold num">{fmtX(ps)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {hist.avgPe != null && pe != null ? <>P/E er {pe > hist.avgPe * 1.15 ? "over" : pe < hist.avgPe * 0.85 ? "under" : "tæt på"} aktiens eget normale leje (median {fmtX(hist.avgPe)}). </> : null}
            {hist.avgPs != null && ps != null ? <>P/S er {ps > hist.avgPs * 1.15 ? "over" : ps < hist.avgPs * 0.85 ? "under" : "tæt på"} det normale (median {fmtX(hist.avgPs)}).</> : null}
          </p>
        </>
      )}
      <h3 className="mb-1 mt-4 text-sm font-semibold">Omvendt DCF – hvad forventer markedet?</h3>
      {!dcf ? <p className="text-sm text-muted-foreground">Kan ikke beregnes, fordi det frie cash flow er negativt eller mangler.</p> : (
        <>
          <p className="text-sm">
            Kursen svarer til, at det frie cash flow ({fmtBig(dcf.fcf, finCurrency)}, {dcf.basis}) vokser{" "}
            <b className="num">{dcf.above ? "over 100 %" : dcf.below ? "under −50 %" : fmtPct(g ?? null)}</b> om året i {DCF.years} år.
          </p>
          <dl className="mt-2 grid grid-cols-3 gap-2">
            {dcf.fairAt.map((x) => (
              <div key={x.g} className="rounded-xl bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">Værdi ved {Math.round(x.g * 100)} % vækst</dt><dd className="text-sm font-medium num">{fmtPrice(x.price, currency)}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">Afkastkrav {DCF.rate * 100} % og {(DCF.terminal * 100).toLocaleString("da-DK")} % vækst efter {DCF.years} år. Et groft pejlemærke – små ændringer i forudsætningerne flytter tallene meget.</p>
        </>
      )}
    </Card>
  );
}
