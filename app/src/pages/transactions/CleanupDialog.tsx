import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import type { Duplicate, Refund } from "@/features/cleanup";
import { useFinance } from "@/features/finance-store";
import { displayName } from "@/lib/display-name";
import { BillSuggestions } from "@/pages/budget/BillSuggestions";

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const h3 = "mb-1 mt-4 text-sm font-semibold first:mt-0";

/** Gennemgå mulige dubletter, returvarer og regninger der kan fordeles. Hvert valg huskes (prefs). */
export function CleanupDialog({ dups, refunds, bills, onClose }: { dups: Duplicate[]; refunds: Refund[]; bills: number; onClose: () => void }) {
  const { state, derived, actions } = useFinance();
  const prefs = state.data?.prefs ?? {};
  const no = (id: string) => actions.setPrefs({ cleanupNo: [...(prefs.cleanupNo ?? []), id].slice(-1000) });
  const ignore = (d: Duplicate) => {
    const before = prefs.ignoredTx ?? [];
    actions.setPrefs({ ignoredTx: [...before, ...d.ids.slice(1)].slice(-1000) });
    actions.notify("success", "Tæller nu kun med én gang.", { label: "Fortryd", run: () => actions.setPrefs({ ignoredTx: before }) });
  };
  const offset = async (r: Refund) => {
    if (await actions.setCategory(r.tx.id, r.categoryId)) actions.notify("success", `Trukket fra ${derived?.classifier.catById(r.categoryId)?.name ?? "købet"}.`);
  };
  const empty = !dups.length && !refunds.length && !bills;
  return (
    <Modal open title="Ryd op i posteringer" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Færdig</Button>}>
      {empty && <p className="text-sm">✅ Alt ser fint ud – intet at rydde op i.</p>}
      {dups.length > 0 && <>
        <h3 className={h3}>Mulige dubletter</h3>
        <p className="mb-1 text-xs text-muted-foreground">Samme beløb, tekst, dato og konto flere gange. Er det en fejl, så tæl den kun med én gang (den bliver stående i listen).</p>
        <ul className="divide-y divide-border">{dups.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1 basis-40"><span className="block truncate font-medium">{displayName(d.tx)} × {d.ids.length}</span>
              <span className="text-xs text-muted-foreground">{day(d.tx.date)} · <Money value={d.tx.amount} signed /></span></span>
            <Button onClick={() => no(d.id)}>Rigtige køb</Button>
            <Button variant="primary" onClick={() => ignore(d)}>Tæl én gang</Button>
          </li>))}</ul>
      </>}
      {refunds.length > 0 && <>
        <h3 className={h3}>Returvarer og penge tilbage</h3>
        <p className="mb-1 text-xs text-muted-foreground">Penge ind fra et sted, du har købt hos. Træk dem fra købet, så tæller de ikke som indtægt.</p>
        <ul className="divide-y divide-border">{refunds.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1 basis-40"><span className="block truncate font-medium">{displayName(r.tx)} <Money value={r.tx.amount} signed className="text-success" /></span>
              <span className="text-xs text-muted-foreground">{day(r.tx.date)} · købt {day(r.purchase.date)} for <Money value={-r.purchase.amount} /> ({derived?.classifier.catById(r.categoryId)?.name})</span></span>
            <Button onClick={() => no(r.id)}>Nej</Button>
            <Button variant="primary" onClick={() => void offset(r)}>Træk fra købet</Button>
          </li>))}</ul>
      </>}
      {bills > 0 && <><h3 className={h3}>Regninger, der kan fordeles over månederne</h3><BillSuggestions compact /></>}
    </Modal>
  );
}
