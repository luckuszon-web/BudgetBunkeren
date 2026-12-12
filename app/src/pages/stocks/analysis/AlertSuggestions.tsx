import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BellPlus, BellRing, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { kindOf } from "@/features/stock-alert-form";
import type { StockWatchApi } from "@/features/stock-watch";
import type { AiAlertSuggestion } from "@/services/schemas-stocks";
import { validRule, type Rule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";
import { AlertIdeaCard } from "./AlertIdeaCard";

const addDays = (iso: string, d: number) => new Date(Date.parse(iso + "T00:00:00Z") + d * 864e5).toISOString().slice(0, 10);
export const suggestionKey = (s: AiAlertSuggestion) => `ny:${s.title}`;

/** Kursalarmer efter analysen: nummererede kort med niveau, forklaring og én knap. Ret tallene, aktivér en ad gangen eller alle. Intet aktiveres automatisk. */
export function AlertSuggestions({ list, symbol, name, currency, date, techScore, wl, onHandled, fromAi }: {
  list: readonly AiAlertSuggestion[]; symbol: string; name: string; currency: string; date: string; techScore: number; wl: StockWatchApi; onHandled: (keys: string[]) => void; fromAi: boolean;
}) {
  const [edits, setEdits] = useState<Record<string, Rule>>({}), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [done, setDone] = useState(0);
  if (!list.length) return done ? <Activated n={done} /> : null;
  const ruleOf = (s: AiAlertSuggestion) => edits[s.title] ?? s.rule;
  const activate = async (items: readonly AiAlertSuggestion[]) => {
    setBusy(true); setError(null);
    try {
      if (!wl.has(symbol)) await wl.saveWatch({ symbol, name, currency });
      for (const s of items) {
        const rule = validRule({ ...ruleOf(s), ...(ruleOf(s).conds.some((c) => c.ind === "score" && (c.op === "riseBy" || c.op === "fallBy")) ? { baseScore: techScore } : {}) });
        if (!rule) throw new Error(`Udfyld tallene i "${s.title}".`);
        await wl.saveAlert({ symbol, title: s.title, kind: kindOf(rule), rule, repeat: s.repeat, source: "ai", priority: s.priority, reason: s.reason, purpose: s.purpose, caveat: s.caveat, expires_at: s.expiresDays ? addDays(date, s.expiresDays) : null });
      }
      setDone(done + items.length); onHandled(items.map(suggestionKey));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><BellRing size={18} className="text-primary" />Foreslåede alarmer</h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">{fromAi ? "AI's forslag ud fra analysen." : "Ud fra kursens niveauer og signaler."} Ret tallet, hvis du vil – du får besked efter børsens lukning.</p>
      <ol className="grid gap-3">
        {list.map((s, i) => (
          <AlertIdeaCard key={s.title} n={i + 1} s={s} rule={ruleOf(s)} currency={currency} busy={busy} recommended={i === 0}
            onRule={(r) => setEdits({ ...edits, [s.title]: r })} onActivate={() => void activate([s])} onSkip={() => onHandled([suggestionKey(s)])} />
        ))}
      </ol>
      {list.length > 1 && <Button variant="primary" className="mt-4 w-full rounded-full" icon={<BellPlus size={16} />} disabled={busy || list.some((s) => !validRule(ruleOf(s)))} onClick={() => void activate(list)}>Aktivér alle anbefalede alarmer</Button>}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {done > 0 && <Activated n={done} />}
      <p className="mt-3 text-xs text-muted-foreground">{wl.has(symbol) ? "Aktive alarmer ser og retter du under Watchlist." : "Aktiverer du en alarm, kommer aktien på din watchlist."} Alarmer er påmindelser – ikke købs- eller salgssignaler.</p>
    </Card>
  );
}

function Activated({ n }: { n: number }) {
  return (
    <p role="status" className="mt-3 flex items-center gap-2 rounded-xl bg-success/10 p-3 text-sm">
      <CheckCircle2 size={16} className="shrink-0 text-success" />{n === 1 ? "1 alarm er aktiveret." : `${n} alarmer er aktiveret.`}
      <Link to="/aktier/watchlist" className="ml-auto font-medium text-primary underline">Se Watchlist</Link>
    </p>
  );
}
