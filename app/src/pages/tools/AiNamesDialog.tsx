import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { nameCandidates, nameChanges } from "@/features/ai-names";
import { useFinance } from "@/features/finance-store";
import { useServices } from "@/features/services-context";

type Change = ReturnType<typeof nameChanges>[number];

/** Engangsoprydning: AI foreslår pænere navne, du vælger hvilke der gemmes (kan altid rettes bagefter i posteringen). */
export function AiNamesButton() {
  const { state, actions } = useFinance();
  const { server } = useServices();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const [changes, setChanges] = useState<Change[] | null>(null), [off, setOff] = useState<Set<string>>(new Set());
  const own = state.data?.prefs?.merchantNames ?? {};

  const run = async () => {
    setOpen(true); setBusy(true); setError(null); setChanges(null); setOff(new Set());
    try {
      const items = nameCandidates(state.data?.transactions ?? [], own);
      if (!items.length) { setChanges([]); return; }
      setChanges(nameChanges(items, await server.aiNames(items.map(({ key, eksempler, nu }) => ({ key, eksempler, nu })))));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const save = () => {
    const chosen = (changes ?? []).filter((c) => !off.has(c.key));
    actions.setPrefs({ merchantNames: { ...own, ...Object.fromEntries(chosen.map((c) => [c.key, c.to])) } });
    actions.notify("success", `${chosen.length} butiksnavne er rettet.`);
    setOpen(false);
  };
  const toggle = (k: string) => setOff((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const n = (changes ?? []).length - off.size;

  return (
    <>
      <button type="button" onClick={() => void run()} className="inline-flex items-center gap-1 text-xs font-medium text-primary"><Sparkles size={13} aria-hidden />Pænere navne</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Pænere butiksnavne"
        footer={changes?.length ? <><Button onClick={() => setOpen(false)}>Fortryd</Button><Button variant="primary" disabled={!n} onClick={save}>Gem {n} navne</Button></> : undefined}>
        {busy && <p className="text-sm text-muted-foreground">AI kigger på dine butikker …</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {changes && !changes.length && <p className="text-sm text-muted-foreground">Navnene ser allerede fine ud – AI havde ingen forslag.</p>}
        {!!changes?.length && (
          <>
            <p className="mb-2 text-xs text-muted-foreground">Fjern fluebenet ved dem, du ikke vil have. Kun butikkernes tekst blev sendt – ingen beløb. Du kan altid rette et navn i posteringen.</p>
            <ul className="divide-y divide-border">
              {changes.map((c) => (
                <li key={c.key}>
                  <label className="flex items-center gap-3 py-2 text-sm">
                    <input type="checkbox" checked={!off.has(c.key)} onChange={() => toggle(c.key)} className="h-4 w-4 accent-[var(--color-primary)]" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-muted-foreground line-through">{c.from}</span><span className="block truncate font-medium">{c.to}</span></span>
                    <span className="shrink-0 text-xs text-muted-foreground num">{c.count}×</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
      </Modal>
    </>
  );
}
