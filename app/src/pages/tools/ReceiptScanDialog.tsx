import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Money } from "@/components/ui/Money";
import { useFinance } from "@/features/finance-store";
import { categoryParts, matchTransaction, receiptTotal, type ReceiptRead } from "@/features/receipt-scan";
import { useServices } from "@/features/services-context";
import { displayName } from "@/lib/display-name";
import { formatKr } from "@/lib/finance-engine";
import { CategorySelect } from "@/pages/transactions/CategorySelect";

const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", timeZone: "UTC" });

/** Viser hvad AI læste på kvitteringen; du kan rette kategorierne. Gem = gem varelinjerne og kategorisér/del bankposteringen op. */
export function ReceiptScanDialog({ read, photo, onClose, onSaved }: { read: ReceiptRead; photo: Blob | null; onClose: () => void; onSaved: () => void }) {
  const { state, actions, user } = useFinance();
  const { receiptScans, receipts } = useServices();
  const [items, setItems] = useState(read.items), [apply, setApply] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const cats = (state.data?.categories ?? []).filter((c) => c.kind === "expense");
  const match = matchTransaction(read, state.data?.transactions ?? []);
  const parts = match ? categoryParts(items, match.amount) : [];
  const catName = (id: string) => cats.find((c) => c.id === id)?.name ?? "?";

  const save = async () => {
    setBusy(true); setError(null);
    try {
      await receiptScans.save({ ...read, items }, match?.id ?? null);
      if (match && apply && parts.length) {
        if (parts.length === 1 || match.manual) await actions.setCategory(match.id, parts[0]!.category_id, { silent: true });
        else await actions.splitTransaction(match.id, parts);
        if (photo && user) await receipts.upload(user.id, match.id, photo).catch(() => undefined);   // billedet på posteringen, hvis lageret findes
      }
      actions.notify("success", match && apply && parts.length ? (parts.length > 1 ? `Kvitteringen er gemt, og købet er delt op i ${parts.length} kategorier.` : `Kvitteringen er gemt – kategori: ${catName(parts[0]!.category_id)}.`) : "Kvitteringen er gemt.");
      onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={read.store || "Kvittering"}
      footer={read.items.length ? <><Button onClick={onClose}>Fortryd</Button><Button variant="primary" disabled={busy} onClick={() => void save()}>{busy ? "Gemmer …" : "Gem"}</Button></> : undefined}>
      {!read.items.length ? <p className="text-sm text-muted-foreground">AI kunne ikke finde nogen varer på billedet. Prøv igen med et skarpt billede, hvor hele kvitteringen er med.</p> : (
        <>
          <p className="mb-3 flex items-baseline justify-between gap-2 text-sm"><span className="text-muted-foreground">{read.date ? day(read.date) : "Ukendt dato"} · {read.items.length} varer</span><b><Money value={receiptTotal(read)} /></b></p>
          <div className="mb-3 rounded-xl border border-border bg-muted/50 p-3 text-sm">
            {match ? (
              <>
                <p>Passer med <b>{displayName(match)}</b> {day(match.date)} (<Money value={match.amount} />).</p>
                {!!parts.length && <label className="mt-2 flex items-start gap-2"><input type="checkbox" checked={apply} onChange={(e) => setApply(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]" />
                  <span>{parts.length > 1 ? `Del posteringen op: ${parts.map((p) => `${catName(p.category_id)} ${formatKr(Math.abs(p.amount))}`).join(", ")}` : `Giv posteringen kategorien ${catName(parts[0]!.category_id)}`}</span></label>}
              </>
            ) : <p className="text-muted-foreground">Ingen bankpostering med samme beløb endnu – varerne tæller med i overblikket alligevel.</p>}
          </div>
          <ul className="divide-y divide-border">
            {items.map((it, i) => (
              <li key={i} className="flex items-center gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1"><span className="block truncate">{it.name || "Ukendt vare"}</span><span className="block text-xs text-muted-foreground">{it.group}</span></span>
                <CategorySelect categories={cats} value={it.category_id} aria-label={`Kategori for ${it.name}`} className="max-w-[9rem]"
                  onChange={(id) => setItems((l) => l.map((x, j) => (j === i ? { ...x, category_id: id } : x)))} />
                <Money value={it.amount} className="w-20 text-right" />
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </Modal>
  );
}
