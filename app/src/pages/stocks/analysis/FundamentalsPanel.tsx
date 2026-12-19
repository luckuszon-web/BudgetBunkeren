import { Card } from "@/components/ui/Card";
import { fmtBig, fmtX, type KeyFinancials } from "@/features/stock-fundamentals";
import { fmtPct, toneOf } from "@/features/stock-view";
import type { AreaScore } from "@/features/stock-score";

/** 3. Regnskab og økonomi (tabel pr. regnskabsår) + værdiansættelse. */
export function FundamentalsPanel({ fin, area, value, crypto }: { fin: KeyFinancials | null; area?: AreaScore; value?: AreaScore; crypto?: boolean }) {
  if (crypto) return <Card title="3. Regnskab og økonomi"><p className="text-sm text-muted-foreground">Kryptovaluta har intet regnskab, ingen indtjening og ingen udbytte. Vurderingen bygger derfor kun på kursen, nyhederne og markedet – regnskab og værdiansættelse tæller ikke med i scoren.</p></Card>;
  if (!fin || !fin.years.length) return <Card title="3. Regnskab og økonomi"><p className="text-sm text-muted-foreground">Yahoo har ingen regnskabstal for denne aktie (typisk fonde, indeks og ETF'er).</p></Card>;
  const ys = fin.years.slice(-4), cur = fin.currency, v = fin.valuation;
  const big = Math.max(...ys.map((y) => Math.abs(y.revenue ?? y.netIncome ?? 0))) >= 5e9, unit = big ? 1e9 : 1e6;
  const amt = (x: number | null) => (x == null ? "–" : (x / unit).toLocaleString("da-DK", { maximumFractionDigits: Math.abs(x / unit) >= 100 ? 0 : 1 }));
  const share = (x: number | null) => (x == null ? "–" : `${(x * 100).toLocaleString("da-DK", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`);
  const rows: [string, (y: (typeof ys)[number]) => string, ((y: (typeof ys)[number]) => number | null)?][] = [
    ["Omsætning", (y) => amt(y.revenue)], ["Vækst", (y) => fmtPct(y.growth), (y) => y.growth],
    ["Nettoresultat", (y) => amt(y.netIncome), (y) => y.netIncome], ["Overskudsgrad", (y) => share(y.netMargin)],
    ["EBIT", (y) => amt(y.ebit)], ["EBIT-margin", (y) => share(y.ebitMargin)], ["EBITDA", (y) => amt(y.ebitda)],
    ["Driftens pengestrøm", (y) => amt(y.opCashFlow)], ["Frit cash flow", (y) => amt(y.fcf), (y) => y.fcf],
    ["Gæld", (y) => amt(y.debt)], ["Likvider", (y) => amt(y.cash)], ["Current ratio", (y) => (y.currentRatio == null ? "–" : fmtX(y.currentRatio))],
  ];
  const stat = (k: string, val: string, hint: string) => <div className="rounded-xl bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-sm font-medium num">{val}</dd><dd className="text-[11px] text-muted-foreground">{hint}</dd></div>;
  return (
    <Card title="3. Regnskab og økonomi" action={area?.score != null ? <span className="text-sm font-semibold num">{area.score}/100</span> : undefined}>
      <p className="mb-2 text-xs text-muted-foreground">Beløb i {big ? "mia." : "mio."} {cur}. Kolonne = regnskabsår (måned/år, hvis året ikke slutter i december).</p>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full whitespace-nowrap text-xs sm:text-sm">
          <thead><tr className="text-xs text-muted-foreground"><th className="px-1 py-1 text-left font-normal">Nøgletal</th>{ys.map((y) => <th key={y.date} className="px-1 py-1 text-right font-normal num">{y.date.slice(5, 7) === "12" ? y.date.slice(0, 4) : `${y.date.slice(5, 7)}/${y.date.slice(2, 4)}`}</th>)}</tr></thead>
          <tbody>{rows.map(([k, f, t]) => <tr key={k} className="border-t border-border"><td className="px-1 py-1 text-muted-foreground">{k}</td>{ys.map((y) => <td key={y.date} className={`px-1 py-1 text-right num ${t ? toneOf(t(y)) : ""}`}>{f(y)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {fin.quarterGrowth && <p className="mt-2 text-sm text-muted-foreground">Seneste kvartal ({fin.quarterGrowth.date}) mod samme kvartal året før: omsætning <span className={`num ${toneOf(fin.quarterGrowth.revenue)}`}>{fmtPct(fin.quarterGrowth.revenue)}</span>, nettoresultat <span className={`num ${toneOf(fin.quarterGrowth.netIncome)}`}>{fmtPct(fin.quarterGrowth.netIncome)}</span>.</p>}
      {area?.text && <p className="mt-2 text-sm">{area.text}</p>}
      <h3 className="mb-2 mt-4 flex items-baseline justify-between text-sm font-semibold">Værdiansættelse{value?.score != null && <span className="num">{value.score}/100</span>}</h3>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {stat("Markedsværdi", fmtBig(v.marketCap, cur), "kurs × antal aktier")}
        {stat("P/E", fmtX(v.pe), v.pe == null ? "negativ/ukendt indtjening" : "kurs ÷ indtjening")}
        {stat("EV/EBITDA", fmtX(v.evEbitda), "virksomhedsværdi ÷ EBITDA")}
        {stat("P/S", fmtX(v.ps), "kurs ÷ omsætning")}
        {stat("P/B", fmtX(v.pb), "kurs ÷ egenkapital")}
        {stat("FCF-afkast", fmtPct(v.fcfYield), "frit cash flow ÷ markedsværdi")}
        {stat("Nettogæld/EBITDA", fmtX(v.netDebtEbitda), "under 2-3x er normalt sundt")}
      </dl>
      {v.basis && <p className="mt-2 text-xs text-muted-foreground">Indtjening: {v.basis}.</p>}
      {value?.text && <p className="mt-2 text-sm">{value.text}</p>}
    </Card>
  );
}
