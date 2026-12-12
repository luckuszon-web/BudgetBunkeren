import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PRIORITY_LABEL, buildRule, defaultCond, kindOf } from "@/features/stock-alert-form";
import type { AlertDraft, Priority, StockAlert } from "@/services/schemas-stock-watch";
import { describeRule, type Cond, type Rule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";
import { CondFields } from "./CondFields";

const MODES = [["all", "Alle skal passe (OG)"], ["any", "Én skal passe (ELLER)"], ["atLeast", "Mindst et antal"]] as const;

/** Opret/ret en alarm: én eller flere betingelser (OG/ELLER/mindst N), daglig/ugentlig, én gang eller gentagende. */
export function AlertEditor({ symbol, currency, price, techScore, alert, onSave, onClose }: {
  symbol: string; currency: string; price: number | null; techScore: number | null; alert?: StockAlert; onSave: (d: AlertDraft) => Promise<unknown>; onClose: () => void;
}) {
  const [conds, setConds] = useState<Cond[]>(alert?.rule.conds ?? [defaultCond("price", price)]);
  const [mode, setMode] = useState<Rule["mode"]>(alert?.rule.mode ?? "all"), [n, setN] = useState(alert?.rule.n ?? 2);
  const [tf, setTf] = useState<Rule["tf"]>(alert?.rule.tf ?? "daily"), [repeat, setRepeat] = useState(alert?.repeat ?? false);
  const [title, setTitle] = useState(alert?.title ?? ""), [priority, setPriority] = useState<Priority>(alert?.priority ?? "normal");
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const rule = buildRule(conds, mode, n, tf, price, techScore);
  const save = async () => {
    if (!rule) { setError("Udfyld alle tal i betingelserne."); return; }
    setBusy(true); setError(null);
    try {
      await onSave({ id: alert?.id, symbol, title: title.trim() || describeRule(rule, currency).slice(0, 120), kind: kindOf(rule), rule, repeat, priority,
        source: alert?.source ?? "manual", reason: alert?.reason ?? "", purpose: alert?.purpose ?? "", caveat: alert?.caveat ?? "", expires_at: alert?.expires_at ?? null, active: true });
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={alert ? "Ret alarm" : "Ny alarm"}
      footer={<><Button onClick={onClose}>Annullér</Button><Button variant="primary" disabled={busy || !rule} onClick={() => void save()}>Gem alarm</Button></>}>
      <div className="grid gap-3">
        {conds.map((c, i) => <CondFields key={i} c={c} i={i} price={price} onChange={(x) => setConds(conds.map((y, k) => (k === i ? x : y)))} onRemove={conds.length > 1 ? () => setConds(conds.filter((_, k) => k !== i)) : undefined} />)}
        {conds.length < 6 && <button type="button" onClick={() => setConds([...conds, defaultCond("rsi", price)])} className="inline-flex items-center gap-1 justify-self-start text-sm font-medium text-primary"><Plus size={14} />Tilføj betingelse</button>}
        {conds.length > 1 && (
          <div className="grid grid-cols-2 gap-2">
            <Label text="Kombinér"><Select value={mode} onChange={(e) => setMode(e.target.value as Rule["mode"])}>{MODES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Select></Label>
            {mode === "atLeast" && <Label text="Antal"><Select value={n} onChange={(e) => setN(Number(e.target.value))}>{conds.map((_, k) => <option key={k} value={k + 1}>{k + 1} af {conds.length}</option>)}</Select></Label>}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Label text="Tidsramme"><Select value={tf} onChange={(e) => setTf(e.target.value as Rule["tf"])}><option value="daily">Daglig lukkekurs</option><option value="weekly">Ugentlig lukkekurs</option></Select></Label>
          <Label text="Udløses"><Select value={repeat ? "1" : "0"} onChange={(e) => setRepeat(e.target.value === "1")}><option value="0">Én gang</option><option value="1">Hver gang</option></Select></Label>
          <Label text="Prioritet"><Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{Object.entries(PRIORITY_LABEL).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Select></Label>
          <Label text="Navn (valgfrit)"><Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Fx Købszone" /></Label>
        </div>
        <p className="rounded-xl bg-muted/50 p-3 text-sm" aria-live="polite">{rule ? <>Besked når: <b>{describeRule(rule, currency)}</b></> : "Udfyld alle tal i betingelserne."}</p>
        <p className="text-xs text-muted-foreground">Tjekkes på afsluttede handelsdage om aftenen, efter de europæiske og amerikanske børser har lukket. Kryds tæller, når de sker; niveauer giver besked, når de bliver opfyldt.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </Modal>
  );
}
