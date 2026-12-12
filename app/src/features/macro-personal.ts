/** "Hvad betyder det for dig": samfundstallene koblet til dine egne tal (løn, gæld, opsparing, bolig). */
import { formatKr, monthOf, shiftMonth, type Classifier } from "@/lib/finance-engine";
import { DEBT_KINDS, type Asset, type IsoDate, type Transaction, type YearMonth } from "@/types/finance";
import { fmtUnit, lastPoint, type Line } from "./macro";

export interface PersonalCard { id: "salary" | "debt" | "savings" | "home"; title: string; text: string; tone: "good" | "bad" | "neutral"; missing?: boolean }

/** Din løn de seneste 3 hele måneder mod de samme 3 måneder året før (i pct.). null = for lidt data. */
export function salaryGrowth(x: { monthTxs: (m: YearMonth) => readonly Transaction[]; classifier: Classifier; salaryCategoryId: string | null }, today: IsoDate): number | null {
  if (!x.salaryCategoryId) return null;
  const sum = (m: YearMonth) => x.monthTxs(m).filter((t) => x.classifier.effCat(t) === x.salaryCategoryId).reduce((s, t) => s + t.amount, 0);
  const now = [1, 2, 3].map((i) => shiftMonth(monthOf(today), -i)), before = now.map((m) => shiftMonth(m, -12));
  const a = now.reduce((s, m) => s + sum(m), 0), b = before.reduce((s, m) => s + sum(m), 0);
  return a > 0 && b > 0 ? (a / b - 1) * 100 : null;
}

const real = (nominal: number, infl: number) => ((1 + nominal / 100) / (1 + infl / 100) - 1) * 100;

export function personalCards(l: Record<string, Line>, me: { salaryGrowth: number | null; assets: readonly Asset[] | null }): PersonalCard[] {
  const v = (id: string) => lastPoint(l[id]?.points)?.v ?? null;
  const cpi = v("cpi"), out: PersonalCard[] = [];
  if (cpi == null) return out;
  const p = (x: number, signed = false) => fmtUnit(x, "pct", signed);

  // Løn
  if (me.salaryGrowth != null) {
    const r = real(me.salaryGrowth, cpi);
    out.push({ id: "salary", title: "Din løn mod priserne", tone: r >= 0 ? "good" : "bad",
      text: `Din løn de seneste 3 måneder er ${p(me.salaryGrowth, true)} i forhold til samme måneder sidste år. Priserne er steget ${p(cpi)}, så din købekraft er ${r >= 0 ? "steget" : "faldet"} ca. ${p(Math.abs(r))}.` });
  } else {
    const w = v("wage");
    out.push({ id: "salary", title: "Din løn mod priserne", tone: "neutral", missing: true,
      text: `Når appen har over et års løn i kategorien "Løn", kan du se din egen reallønsudvikling her.${w != null ? ` Danskerne generelt: lønnen stiger ${p(w)}, priserne ${p(cpi)}.` : ""}` });
  }

  // Gæld
  const debts = (me.assets ?? []).filter((a) => DEBT_KINDS.has(a.kind) && a.value > 0), debt = debts.reduce((s, a) => s + a.value, 0);
  out.push(debt > 0
    ? { id: "debt", title: "Din gæld og renten", tone: "neutral",
        text: `Du har ${formatKr(debt)} i gæld. Stiger renten 1 procentpoint, koster det ca. ${formatKr((debt * 0.01) / 12)} mere om måneden på den del, der har variabel rente. Fast rente på nye boliglån er nu ${p(v("mortFix") ?? 0)}, variabel ${p(v("mortVar") ?? 0)}.` }
    : { id: "debt", title: "Din gæld og renten", tone: "neutral", missing: true, text: "Registrér dine lån under Planlæg → Gæld, så kan du se, hvad en rentestigning koster dig om måneden." });

  // Opsparing
  const cash = (me.assets ?? []).filter((a) => a.kind === "cash").reduce((s, a) => s + a.value, 0), dep = v("bankDep");
  if (cash > 0 && dep != null) {
    const r = real(dep, cpi), kr = (cash * r) / 100;
    out.push({ id: "savings", title: "Dine penge på kontoen", tone: r >= 0 ? "good" : "bad",
      text: `Bankerne giver i snit ${p(dep)} i rente på indlån, mens priserne stiger ${p(cpi)}. Dine ${formatKr(cash)} på konti ${kr >= 0 ? "vinder" : "mister"} derfor ca. ${formatKr(Math.abs(kr))} i købekraft om året.${r < 0 ? " Overvej en højrentekonto eller at investere det, du ikke skal bruge." : ""}` });
  } else {
    out.push({ id: "savings", title: "Dine penge på kontoen", tone: "neutral", missing: true, text: "Tilføj dine konti under Planlæg → Formue, så kan du se, hvad inflationen koster din opsparing." });
  }

  // Bolig
  const home = (me.assets ?? []).filter((a) => a.kind === "property").reduce((s, a) => s + a.value, 0), kbh = v("houseKbh"), dk = v("houseDk");
  if (home > 0 && (kbh != null || dk != null)) {
    const parts = [kbh != null && `lejligheder i København ${p(kbh, true)} (≈ ${formatKr((home * kbh) / 100)})`, dk != null && `huse i hele landet ${p(dk, true)} (≈ ${formatKr((home * dk) / 100)})`].filter(Boolean);
    out.push({ id: "home", title: "Din bolig", tone: "neutral",
      text: `Det seneste år er ${parts.join(" og ")}. Fulgte din bolig til ${formatKr(home)} markedet, svarer det til ændringen i parentes. Opdatér værdien under Planlæg, når du har et nyt skøn.` });
  }
  return out;
}
