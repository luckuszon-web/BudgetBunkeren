import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BellPlus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { PRIORITY_LABEL, kindOf, valuesOf } from "@/features/stock-alert-form";
import type { StockWatchApi } from "@/features/stock-watch";
import type { AiAlertSuggestion } from "@/services/schemas-stocks";
import { describeRule, validRule, type Rule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";

const addDays = (iso: string, d: number) => new Date(Date.parse(iso + "T00:00:00Z") + d * 864e5).toISOString().slice(0, 10);
export const suggestionKey = (s: AiAlertSuggestion) => `ny:${s.title}`;

/** AI'ens forslag til alarmer efter en analyse: ret tallene, aktivér en ad gangen eller alle. Intet aktiveres automatisk. */
export function AlertSuggestions({ list, symbol, name, currency, date, techScore, wl, onHandled }: {
  list: readonly AiAlertSuggestion[]; symbol: string; name: string; currency: string; date: string; techScore: number; wl: StockWatchApi; onHandled: (keys: string[]) => void;
}) {
  const [edits, setEdits] = useState<Record<string, Rule>>({}), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  if (!list.length) return null;
  const ruleOf = (s: AiAlertSuggestion) => edits[s.title] ?? s.rule;
  const setVal = (s: AiAlertSuggestion, i: number, k: "value" | "value2", v: string) => {
    const r = ruleOf(s), n = Number(v.replace(",", "."));
    setEdits({ ...edits, [s.title]: { ...r, conds: r.conds.map((c, j) => (j === i ? { ...c, [k]: v.trim() && Number.isFinite(n) ? n : undefined } : c)) } });
  };
  const activate = async (items: readonly AiAlertSuggestion[]) => {
    setBusy(true); setError(null);
    try {
      if (!wl.has(symbol)) await wl.saveWatch({ symbol, name, currency });
      for (const s of items) {
        const rule = validRule({ ...ruleOf(s), ...(ruleOf(s).conds.some((c) => c.ind === "score" && (c.op === "riseBy" || c.op === "fallBy")) ? { baseScore: techScore } : {}) });
        if (!rule) throw new Error(`Udfyld tallene i "${s.title}".`);
        await wl.saveAlert({ symbol, title: s.title, kind: kindOf(rule), rule, repeat: s.repeat, source: "ai", priority: s.priority, reason: s.reason, purpose: s.purpose, caveat: s.caveat, expires_at: s.expiresDays ? addDays(date, s.expiresDays) : null });
      }
      onHandled(items.map(suggestionKey));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-base font-semibold"><Sparkles size={16} className="text-primary" />Foreslåede alarmer</h2>
      <p className="mb-3 text-sm text-muted-foreground">Ud fra analysen. Ret tallene, hvis du vil, og aktivér dem, du vil have besked om. De tjekkes efter børsernes lukning.</p>
      <ul className="grid gap-3">
        {list.map((s) => { const r = ruleOf(s), ok = !!validRule(r); return (
          <li key={s.title} className="rounded-xl border border-border p-3">
            <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">{s.title}
              <span className={`rounded-full px-1.5 text-[10px] font-semibold ${s.priority === "hoej" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>{PRIORITY_LABEL[s.priority]}</span>
              {s.purpose && <span className="text-xs font-normal text-muted-foreground">· {s.purpose}</span>}</p>
            <p className="mt-1 text-sm">{ok ? describeRule(r, currency) : "Udfyld tallene."}{s.repeat ? " · hver gang" : ""}</p>
            {r.conds.some((c) => valuesOf(c) > 0) && (
              <div className="mt-2 flex flex-wrap gap-2">{r.conds.flatMap((c, i) => (["value", "value2"] as const).slice(0, valuesOf(c)).map((k) => (
                <Input key={`${i}${k}`} aria-label={`${s.title}: tal ${i + 1}${k === "value2" ? " (til)" : ""}`} inputMode="decimal" value={c[k] ?? ""} onChange={(e) => setVal(s, i, k, e.target.value)} className="num !w-24" />
              )))}</div>
            )}
            {s.reason && <p className="mt-2 text-xs text-muted-foreground">{s.reason}</p>}
            {s.caveat && <p className="mt-1 text-xs text-muted-foreground"><b>Fanger ikke:</b> {s.caveat}</p>}
            {s.expiresDays > 0 && <p className="mt-1 text-xs text-muted-foreground">Udløber efter {s.expiresDays} dage.</p>}
            <div className="mt-2 flex gap-2">
              <Button variant="soft" icon={<BellPlus size={15} />} disabled={busy || !ok} onClick={() => void activate([s])}>Aktivér</Button>
              <Button disabled={busy} onClick={() => onHandled([suggestionKey(s)])}>Fravælg</Button>
            </div>
          </li>
        ); })}
      </ul>
      {list.length > 1 && <Button variant="primary" className="mt-3 w-full" icon={<BellPlus size={16} />} disabled={busy || list.some((s) => !validRule(ruleOf(s)))} onClick={() => void activate(list)}>Aktivér alle anbefalede alarmer</Button>}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{wl.has(symbol) ? <>Du kan altid rette eller slå dem fra under <Link to="/aktier/watchlist" className="text-primary underline">Watchlist</Link>.</> : "Aktiverer du en alarm, kommer aktien på din watchlist."} Alarmer er påmindelser – ikke købs- eller salgssignaler.</p>
    </Card>
  );
}
