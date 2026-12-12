import { useRef, useState } from "react";
import { Camera, ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { groupTotals, type ReceiptRead } from "@/features/receipt-scan";
import { useFinance } from "@/features/finance-store";
import { useResource, useServices } from "@/features/services-context";
import { shrinkImage } from "@/lib/image";
import { todayIso } from "@/lib/today";
import { ReceiptScanDialog } from "./ReceiptScanDialog";

const RANGES = [["month", "Måned"], ["3m", "3 mdr."], ["year", "I år"], ["all", "Alt"]] as const;
type Range = (typeof RANGES)[number][0];
function fromDate(r: Range, today: string) {
  if (r === "month") return today.slice(0, 8) + "01";
  if (r === "year") return today.slice(0, 5) + "01-01";
  if (r === "3m") { const d = new Date(`${today}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 3); return d.toISOString().slice(0, 10); }
  return "0000-01-01";
}
const toBase64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.onerror = () => rej(r.error); r.readAsDataURL(b); });

/** Værktøjer → Kvitteringer: scan en kvittering (AI læser varerne) og se, hvad pengene går til pr. varegruppe. */
export function ReceiptsTool() {
  const { state } = useFinance();
  const { server, receiptScans } = useServices();
  const scans = useResource((s) => s.receiptScans.list(), []);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const [read, setRead] = useState<{ r: ReceiptRead; photo: Blob } | null>(null), [range, setRange] = useState<Range>("month"), [open, setOpen] = useState<string | null>(null);
  const today = todayIso(), sum = groupTotals(scans.data ?? [], fromDate(range, today), today);

  const scan = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); setError(null);
    try {
      const photo = await shrinkImage(f, 1600, 0.85);
      const cats = (state.data?.categories ?? []).filter((c) => c.kind === "expense").map((c) => ({ id: c.id, name: c.name }));
      setRead({ r: await server.scanReceipt(await toBase64(photo), photo.type || "image/jpeg", cats), photo });
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const remove = async (id: string) => { if (!confirm("Slet den scannede kvittering?")) return; await receiptScans.remove(id); await scans.reload(); };

  return (
    <>
      <Card className="mb-4">
        <p className="mb-3 text-sm text-muted-foreground">Tag et billede af en kvittering. AI læser varerne, fordeler dem på dine kategorier og deler bankposteringen op, så fx sæbe fra Netto ikke tæller som dagligvarer. Billedet sendes til AI for at blive læst og gemmes ikke der.</p>
        <input ref={input} type="file" accept="image/*" className="hidden" aria-label="Vælg billede af kvittering" onChange={(e) => { void scan(e.target.files?.[0]); e.target.value = ""; }} />
        <Button variant="primary" icon={<Camera size={16} />} disabled={busy} onClick={() => input.current?.click()}>{busy ? "AI læser kvitteringen …" : "Scan kvittering"}</Button>
        {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      </Card>

      <section aria-label="Hvad går pengene til" className="mb-4">
        <h2 className="mb-2 text-base font-semibold">Hvad går pengene til</h2>
        <div role="tablist" className="mb-3 flex gap-1 rounded-xl bg-muted p-1 text-sm">
          {RANGES.map(([id, label]) => <button key={id} role="tab" aria-selected={range === id} onClick={() => setRange(id)}
            className={`flex-1 rounded-lg px-2 py-1.5 ${range === id ? "bg-card font-medium shadow-sm" : "text-muted-foreground"}`}>{label}</button>)}
        </div>
        {!sum.count ? <p className="text-sm text-muted-foreground">{scans.loading ? "Henter …" : "Ingen scannede kvitteringer i perioden endnu."}</p> : (
          <Card>
            <p className="mb-3 text-sm text-muted-foreground">{sum.count} {sum.count === 1 ? "kvittering" : "kvitteringer"} · <Money value={sum.total} /></p>
            <ul className="space-y-1">
              {sum.groups.map((g) => (
                <li key={g.group}>
                  <button type="button" aria-expanded={open === g.group} onClick={() => setOpen(open === g.group ? null : g.group)} className="w-full py-1.5 text-left text-sm">
                    <span className="flex items-baseline justify-between gap-2"><span className="flex items-center gap-1">{g.group}<ChevronDown size={14} className={`text-muted-foreground transition-transform ${open === g.group ? "rotate-180" : ""}`} /></span>
                      <span><Money value={g.amount} /> <span className="num text-xs text-muted-foreground">{Math.round(g.share * 100)} %</span></span></span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(2, g.share * 100)}%` }} /></span>
                  </button>
                  {open === g.group && <ul className="mb-2 ml-3 text-xs text-muted-foreground">{g.items.slice(0, 8).map((i) => <li key={i.name} className="flex justify-between py-0.5"><span className="truncate">{i.name}{i.count > 1 ? ` ×${i.count}` : ""}</span><Money value={i.amount} /></li>)}</ul>}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      {!!scans.data?.length && (
        <section aria-label="Scannede kvitteringer">
          <h2 className="mb-2 text-base font-semibold">Scannede kvitteringer</h2>
          <Card className="p-0">
            <ul className="divide-y divide-border">
              {scans.data.slice(0, 30).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{s.store || "Kvittering"}</span><span className="block text-xs text-muted-foreground">{s.date || s.created.slice(0, 10)} · {s.items.length} varer{s.tx_id ? " · koblet til posteringen" : ""}</span></span>
                  <Money value={s.total} />
                  <button type="button" aria-label={`Slet kvitteringen fra ${s.store || "butikken"}`} onClick={() => void remove(s.id)} className="text-muted-foreground hover:text-destructive"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
      {read && <ReceiptScanDialog read={read.r} photo={read.photo} onClose={() => setRead(null)} onSaved={() => { setRead(null); void scans.reload(); }} />}
    </>
  );
}
