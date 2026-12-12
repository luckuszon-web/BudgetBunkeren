import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { explainVariable, type ExplainFinding } from "@/features/forecast-explain";
import { displayName } from "@/lib/display-name";
import { monthName } from "@/lib/today";

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", timeZone: "UTC" });

/** "Hvorfor dette tal?": de måneder prognosens variable forbrug bygger på + mulige årsager, du selv kan rette. */
export function ForecastExplainDialog({ onClose }: { onClose: () => void }) {
  const { state, derived, actions } = useFinance();
  const f = derived?.forecast, data = state.data;
  if (!f || !derived || !data) return null;
  const prefs = data.prefs ?? {}, fixedCats = prefs.fixedCats ?? [];
  const months = f.variable.months.map((m) => m.month);
  const findings = explainVariable({ months, monthTxs: (m) => derived.calcTxs.filter((t) => t.date.startsWith(m)), c: derived.classifier,
    fixed: derived.fixedExpenses, categories: data.categories, fixedCats });
  const median = f.variable.method === "median";

  const action = (x: ExplainFinding) => {
    if (x.kind === "big") return <Button onClick={() => void actions.setOneOff(x.tx.id, true)}>Engangskøb</Button>;
    if (x.kind === "fixedLike") return <Button onClick={() => { actions.setPrefs({ fixedCats: [...fixedCats, x.category.id] }); actions.notify("success", `${x.category.name} tæller nu som fast udgift.`); }}>Gør fast</Button>;
    if (x.kind === "uncategorized") return <Link to="/posteringer" onClick={onClose} className="inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-medium text-primary">Giv kategori</Link>;
    if (!median) return <Button onClick={() => actions.setPrefs({ forecastVar: "median" })}>Brug median</Button>;
    return null;
  };
  const text = (x: ExplainFinding) => {
    if (x.kind === "outlier") return <><b>{monthName(x.month)}</b> var usædvanlig dyr: <Money value={x.amount} /> mod ca. <Money value={x.others} /> i de andre måneder.{median ? " Den tæller ikke med, fordi du bruger median." : " Med median i stedet for snit tæller den ikke med."}</>;
    if (x.kind === "big") return <>Stort køb: <b>{displayName(x.tx)}</b> {day(x.tx.date)} (<Money value={x.tx.amount} />). Var det et engangskøb, tæller det ikke med i prognosen.</>;
    if (x.kind === "fixedLike") return <><b>{x.category.name}</b> koster ca. <Money value={x.amount} /> hver måned og ligner en fast udgift – så hører den under faste udgifter, ikke variabelt forbrug.</>;
    return <><b>{x.count}</b> {x.count === 1 ? "postering" : "posteringer"} uden kategori tæller som variabelt forbrug (ca. <Money value={x.amount} /> pr. måned). Er det fx overførsler til dig selv, så giv dem den rigtige kategori.</>;
  };

  return (
    <Modal open onClose={onClose} title="Variabelt forbrug – hvorfor dette tal?" footer={<Button onClick={onClose}>Luk</Button>}>
      <h3 className="mb-1 text-sm font-semibold">Sådan er tallet regnet</h3>
      <p className="mb-2 text-xs text-muted-foreground">Alt du har brugt i de seneste hele måneder – minus faste udgifter, opsparing og engangskøb.</p>
      <dl className="mb-2 space-y-1 text-sm">
        {f.variable.months.map((m) => <div key={m.month} className="flex justify-between"><dt className="capitalize text-muted-foreground">{monthName(m.month)}</dt><dd><Money value={m.amount} /></dd></div>)}
        <div className="flex justify-between border-t border-border pt-1 font-medium"><dt>{median ? "Median (midterste måned)" : "Snit"}</dt><dd><Money value={f.variable.avg} /></dd></div>
      </dl>
      {derived.forecastSkipped && <p className="mb-2 text-xs text-muted-foreground">{monthName(derived.forecastSkipped)} er sprunget over, fordi dine data kun dækker en del af måneden.</p>}
      <label className="mb-4 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={median} onChange={(e) => actions.setPrefs({ forecastVar: e.target.checked ? "median" : "avg" })} className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]" />
        <span>Brug median i stedet for snit <span className="block text-xs text-muted-foreground">Så trækker én usædvanlig dyr eller billig måned ikke tallet skævt.</span></span>
      </label>
      <h3 className="mb-1 text-sm font-semibold">Mulige årsager</h3>
      {!findings.length ? <p className="text-sm text-muted-foreground">Intet usædvanligt fundet. Ser tallet stadig forkert ud, så tjek om nogle posteringer har en forkert kategori.</p> : (
        <ul className="divide-y divide-border">
          {findings.map((x, k) => (
            <li key={k} className="flex items-center gap-3 py-2.5 text-sm">
              <p className="min-w-0 flex-1">{text(x)}</p>
              <span className="shrink-0">{action(x)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Rettelserne slår igennem med det samme og gælder hele appen.</p>
    </Modal>
  );
}
