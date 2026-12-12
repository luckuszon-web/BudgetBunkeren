import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PRIORITY_LABEL, kindOf } from "@/features/stock-alert-form";
import type { StockWatchApi } from "@/features/stock-watch";
import type { AiAlertChange } from "@/services/schemas-stocks";
import { describeRule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";

const ACTION = { juster: "Justér", fjern: "Fjern", prioritet: "Ny prioritet", behold: "Behold" } as const;
export const changeKey = (c: AiAlertChange) => `ret:${c.alertId}:${c.action}`;

/** Ny analyse af en aktie med alarmer: AI foreslår at justere, fjerne eller omprioritere. Intet ændres uden "Godkend". */
export function AlertChanges({ list, currency, wl, onHandled }: { list: readonly AiAlertChange[]; currency: string; wl: StockWatchApi; onHandled: (keys: string[]) => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const items = list.flatMap((c) => { const a = wl.alerts.find((x) => x.id === c.alertId); return a && c.action !== "behold" ? [{ c, a }] : []; });
  const kept = list.filter((c) => c.action === "behold" && wl.alerts.some((x) => x.id === c.alertId)).length;
  if (!items.length) return kept ? <p className="text-sm text-muted-foreground">AI'en foreslår at beholde dine {kept} alarmer på aktien, som de er.</p> : null;
  const approve = async ({ c, a }: (typeof items)[number]) => {
    setBusy(true); setError(null);
    try {
      if (c.action === "fjern") await wl.removeAlert(a.id);
      else if (c.action === "prioritet") await wl.saveAlert({ ...a, priority: c.priority });
      else if (c.rule) await wl.saveAlert({ ...a, rule: c.rule, kind: kindOf(c.rule), title: a.source === "ai" ? describeRule(c.rule, currency).slice(0, 120) : a.title });
      onHandled([changeKey(c)]);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <Card>
      <h2 className="text-base font-semibold">Forslag til dine alarmer</h2>
      <p className="mb-3 text-sm text-muted-foreground">Ud fra den nye analyse. Intet ændres, før du godkender.</p>
      <ul className="grid gap-3">
        {items.map(({ c, a }) => (
          <li key={changeKey(c)} className="rounded-xl border border-border p-3 text-sm">
            <p><b>{ACTION[c.action]}:</b> {a.title}</p>
            {c.action === "juster" && c.rule && <p className="mt-1">Nu: <span className="text-muted-foreground">{describeRule(a.rule, currency)}</span><br />Ny: <b>{describeRule(c.rule, currency)}</b></p>}
            {c.action === "prioritet" && <p className="mt-1">{PRIORITY_LABEL[a.priority]} → <b>{PRIORITY_LABEL[c.priority]}</b></p>}
            {c.reason && <p className="mt-1 text-xs text-muted-foreground">{c.reason}</p>}
            <div className="mt-2 flex gap-2">
              <Button variant="soft" icon={<Check size={15} />} disabled={busy} onClick={() => void approve({ c, a })}>Godkend</Button>
              <Button icon={<X size={15} />} disabled={busy} onClick={() => onHandled([changeKey(c)])}>Afvis</Button>
            </div>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </Card>
  );
}
