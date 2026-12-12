import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { buildMonthCheck } from "@/features/month-check";
import { suggestBudget } from "@/features/budget-suggest";
import { formatKr } from "@/lib/finance-engine";
import { currentMonth, monthName } from "@/lib/today";

const STEPS = ["Mangler kategori", "Over budget", "Justér budgetter", "Resultat"] as const;

/** Fire korte trin. "Færdig" gemmes i prefs.monthChecks, så kortet forsvinder på alle enheder. */
export function MonthCheckDialog({ month, onClose }: { month: string; onClose: () => void }) {
  const { state, derived, actions } = useFinance();
  const nav = useNavigate();
  const [step, setStep] = useState(0), [used, setUsed] = useState<Set<string>>(new Set());
  const r = useMemo(() => (derived ? buildMonthCheck(month, { ...derived.scoreCtx, c: derived.classifier }) : null), [derived, month]);
  if (!r || !derived) return null;
  const name = monthName(month, false);
  const adjust = r.over.filter((o) => !o.category.budget_week).map((o) => ({ ...o, s: suggestBudget(o.category.id, "month", derived, currentMonth()) }))
    .filter((o) => o.s && o.s.amount > o.category.monthly_budget);
  const finish = () => {
    actions.setPrefs({ monthChecks: [...(state.data?.prefs?.monthChecks ?? []), month].slice(-240) });
    actions.notify("success", `Månedens tjek for ${name} er klaret.`);
    onClose();
  };
  const goUncat = () => {
    actions.setPeriod({ gran: "month", key: month }); actions.setFilters({ kind: "uncategorized" });
    onClose(); void nav({ to: "/posteringer" });
  };
  const use = async (o: (typeof adjust)[number]) => {
    const saved = await actions.saveCategory({ id: o.category.id, name: o.category.name, kind: o.category.kind, monthly_budget: o.s!.amount });
    if (saved) setUsed((u) => new Set(u).add(o.category.id));
  };
  const last = step === STEPS.length - 1;
  return (
    <Modal open title={`Månedens tjek – ${name}`} onClose={onClose}
      footer={<>{step > 0 && <Button onClick={() => setStep(step - 1)}>Tilbage</Button>}
        <Button variant="primary" onClick={() => (last ? finish() : setStep(step + 1))}>{last ? "Færdig" : "Næste"}</Button></>}>
      <ol className="mb-4 flex gap-1" aria-label={`Trin ${step + 1} af ${STEPS.length}`}>
        {STEPS.map((s, i) => <li key={s} title={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />)}
      </ol>
      <h3 className="mb-2 font-semibold">{step + 1}. {STEPS[step]}</h3>
      {step === 0 && (r.uncategorized ? <>
        <p className="text-sm text-muted-foreground">{r.uncategorized === 1 ? "1 postering" : `${r.uncategorized} posteringer`} i {name} mangler en kategori. Så længe de mangler, er budgetter og tal mindre præcise.</p>
        <Button variant="primary" className="mt-3" onClick={goUncat}>Kategorisér nu</Button>
      </> : <p className="text-sm">✅ Alle posteringer i {name} har en kategori.</p>)}
      {step === 1 && (r.over.length ? <>
        <p className="mb-2 text-sm text-muted-foreground">{r.over.length === 1 ? "Én budgetpost" : `${r.over.length} budgetposter`} gik over i {name}:</p>
        <ul className="divide-y divide-border">
          {r.over.map((o) => (
            <li key={o.category.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate"><CategoryIcon category={o.category} inline />{o.category.name}</span>
              <span className="text-xs text-muted-foreground num">{formatKr(o.spent)} af {formatKr(o.budget)}</span>
              <span className="font-medium text-destructive num">+{formatKr(o.spent - o.budget)}</span>
            </li>
          ))}
        </ul>
      </> : <p className="text-sm">✅ Du holdt alle månedsbudgetter i {name}.</p>)}
      {step === 2 && (adjust.length ? <>
        <p className="mb-2 text-sm text-muted-foreground">Går budgettet over hver gang, er det måske for lavt sat. Forslag ud fra dit snit de seneste måneder:</p>
        <ul className="divide-y divide-border">
          {adjust.map((o) => (
            <li key={o.category.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{o.category.name}</span>
              <span className="text-xs text-muted-foreground num">{formatKr(o.category.monthly_budget)} → <b className="text-foreground">{formatKr(o.s!.amount)}</b></span>
              {used.has(o.category.id) ? <span className="text-xs text-success">Opdateret</span>
                : <Button onClick={() => void use(o)} aria-label={`Brug forslag til ${o.category.name}`}>Brug</Button>}
            </li>
          ))}
        </ul>
      </> : <p className="text-sm">✅ Dine budgetter ser ud til at passe – intet at justere.</p>)}
      {step === 3 && <>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-muted p-3"><dt className="text-muted-foreground">Indtægter</dt><dd className="text-lg font-semibold"><Money value={r.inc} /></dd></div>
          <div className="rounded-xl bg-muted p-3"><dt className="text-muted-foreground">Udgifter</dt><dd className="text-lg font-semibold"><Money value={r.out} /></dd></div>
        </dl>
        <p className="mt-3 text-sm">
          {r.left >= 0 ? <>Du fik <Money value={r.left} className="font-semibold text-success" /> tilovers</> : <>Du brugte <Money value={-r.left} className="font-semibold text-destructive" /> mere end du tjente</>}
          {r.rate !== null && r.left > 0 && <> – {Math.round(r.rate * 100)} % af indtægten</>}
          {r.prevLeft !== null && <>. Måneden før: <Money value={r.prevLeft} /></>}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Tryk Færdig, så forsvinder tjekket til næste måned.</p>
      </>}
    </Modal>
  );
}
