import { useMemo } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { Button } from "@/components/ui/Button";
import { useFinance } from "@/features/finance-store";
import { detectFixedExpenses, monthlyEquivalent, monthOf, shiftMonth, sumOut } from "@/lib/finance-engine";
import { isHiddenCat } from "@/lib/display-name";
import { merchantName } from "@/lib/merchant-name";
import { todayIso } from "@/lib/today";

const LIKELY = /(^|\s)(husleje|bolig|leje|forsikring|el|varme|vand|forsyning|internet|telefon|mobil|abonnement|lån|institution|fagforening|a-kasse|licens)/i;
const box = "h-4 w-4 shrink-0 accent-[var(--color-primary)]";

/** Vælg selv hvad der er faste udgifter: hele kategorier (fx Husleje) til, fundne betalinger fra. Gemmes i prefs. */
export function FixedDialog({ onClose }: { onClose: () => void }) {
  const { state, derived, actions } = useFinance();
  const prefs = state.data?.prefs ?? {}, cats = new Set(prefs.fixedCats ?? []), off = new Set(prefs.fixedOff ?? []);
  const expense = (state.data?.categories ?? []).filter((c) => c.kind === "expense" && !isHiddenCat(c.id))
    .sort((a, b) => Number(LIKELY.test(b.name)) - Number(LIKELY.test(a.name)) || a.name.localeCompare(b.name, "da"));
  // Alle fundne (også dem du har slået fra), så de kan slås til igen
  const found = useMemo(() => (derived ? detectFixedExpenses(derived.calcTxs, monthOf(todayIso()), derived.classifier, { cats: prefs.fixedCats })
    .filter((f) => !f.byCategory && f.amount > 0).sort((a, b) => monthlyEquivalent(b) - monthlyEquivalent(a)) : []), [derived, prefs.fixedCats]);
  const toggle = (list: Set<string>, id: string) => { const n = new Set(list); if (n.has(id)) n.delete(id); else n.add(id); return [...n]; };
  const prevTxs = derived?.monthTxs(shiftMonth(monthOf(todayIso()), -1)) ?? [];
  const lastMonth = (id: string) => (derived ? sumOut(prevTxs.filter((t) => String(derived.classifier.effCat(t)) === id), derived.classifier) : 0);
  const counted = (id: string) => derived?.fixedExpenses.find((f) => f.key === `kat:${id}`)?.amount ?? null;
  const total = derived?.fixedExpenses.filter((f) => f.amount > 0).reduce((s, f) => s + monthlyEquivalent(f), 0) ?? 0;
  return (
    <Modal open title="Tilpas faste udgifter" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Færdig</Button>}>
      <p className="mb-3 text-sm">Faste udgifter i alt: <Money value={total} className="font-semibold" />/md.</p>
      <h3 className="text-sm font-semibold">Kategorier, der altid er faste</h3>
      <p className="mb-2 text-xs text-muted-foreground">Sæt flueben ved fx Husleje – så tæller alt i kategorien med som fast udgift (det typiske beløb pr. måned), også hvis teksten fra banken skifter.</p>
      <ul className="mb-4 grid gap-1 sm:grid-cols-2">
        {expense.map((c) => (
          <li key={c.id}><label className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
            <input type="checkbox" className={box} checked={cats.has(c.id)} onChange={() => actions.setPrefs({ fixedCats: toggle(cats, c.id) })} />
            <span className="min-w-0 flex-1 truncate"><CategoryIcon category={c} inline />{c.name}</span>
            {cats.has(c.id) ? (counted(c.id) != null ? <span className="shrink-0 text-xs font-medium text-success">tæller <Money value={counted(c.id)!} />/md.</span>
              : <span className="shrink-0 text-xs text-warning">ingen betalinger de sidste 3 mdr.</span>)
              : lastMonth(c.id) > 0 && <Money value={lastMonth(c.id)} className="shrink-0 text-xs text-muted-foreground" />}
          </label></li>
        ))}
      </ul>
      <h3 className="text-sm font-semibold">Fundet automatisk</h3>
      <p className="mb-2 text-xs text-muted-foreground">Betalinger appen har set gå igen. Fjern fluebenet ved dem, der ikke er faste.</p>
      {!found.length ? <p className="text-sm text-muted-foreground">Ingen fundet endnu.</p> : (
        <ul className="divide-y divide-border">
          {found.map((f) => (
            <li key={f.key}><label className="flex items-center gap-2 py-2 text-sm">
              <input type="checkbox" className={box} checked={!off.has(f.key)} onChange={() => actions.setPrefs({ fixedOff: toggle(off, f.key) })} />
              <span className="min-w-0 flex-1 truncate">{merchantName(f.name)}{f.cadence !== "monthly" && <span className="text-xs text-muted-foreground"> ({f.cadence === "quarterly" ? "kvartal" : "år"})</span>}</span>
              <Money value={monthlyEquivalent(f)} className={off.has(f.key) ? "text-muted-foreground line-through" : ""} />
            </label></li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
