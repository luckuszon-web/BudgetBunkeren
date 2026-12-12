import { useState } from "react";
import { BellPlus, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { valuesOf } from "@/features/stock-alert-form";
import { presentIdea } from "@/features/stock-alert-ideas";
import { fmtPrice } from "@/features/stock-view";
import type { AiAlertSuggestion } from "@/services/schemas-stocks";
import { describeRule, validRule, type Rule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";

/** Ét alarmforslag som kort: nummer og titel, stort niveau, kort forklaring og én knap (grøn for de anbefalede). */
export function AlertIdeaCard({ n, s, rule, currency, busy, recommended, onRule, onActivate, onSkip }: {
  n: number; s: AiAlertSuggestion; rule: Rule; currency: string; busy: boolean; recommended: boolean; onRule: (r: Rule) => void; onActivate: () => void; onSkip: () => void;
}) {
  const [edit, setEdit] = useState(false);
  const ok = !!validRule(rule), p = presentIdea({ ...s, rule }, currency, fmtPrice, describeRule);
  const setVal = (i: number, k: "value" | "value2", v: string) => {
    const x = Number(v.replace(",", "."));
    onRule({ ...rule, conds: rule.conds.map((c, j) => (j === i ? { ...c, [k]: v.trim() && Number.isFinite(x) ? x : undefined } : c)) });
  };
  return (
    <li className="relative rounded-2xl border border-border bg-muted/40 p-4">
      <div className="flex items-start gap-2 pr-7">
        <p className="flex-1 font-semibold">{n}. {s.title}</p>
        {recommended && <span className="shrink-0 rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">Anbefalet</span>}
      </div>
      <button type="button" onClick={onSkip} disabled={busy} aria-label={`Fravælg ${s.title}`} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"><X size={16} /></button>
      <p className="mt-2 flex items-center gap-2 font-display text-2xl font-semibold leading-tight num">
        {ok ? p.big : "Udfyld tallet"}
        {p.editable && !edit && <button type="button" onClick={() => setEdit(true)} aria-label={`Ret tal for ${s.title}`} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"><Pencil size={15} /></button>}
      </p>
      {edit && (
        <div className="mt-2 flex flex-wrap gap-2">{rule.conds.flatMap((c, i) => (["value", "value2"] as const).slice(0, valuesOf(c)).map((k) => (
          <Input key={`${i}${k}`} aria-label={`${s.title}: tal ${i + 1}${k === "value2" ? " (til)" : ""}`} inputMode="decimal" value={c[k] ?? ""} onChange={(e) => setVal(i, k, e.target.value)} className="num !w-28" />
        )))}</div>
      )}
      {(p.text || s.reason) && <p className="mt-2 text-sm text-muted-foreground">{[p.text, s.reason].filter(Boolean).join(" ")}</p>}
      {s.caveat && <p className="mt-1 text-xs text-muted-foreground"><b>Fanger ikke:</b> {s.caveat}</p>}
      {(s.repeat || s.expiresDays > 0) && <p className="mt-1 text-xs text-muted-foreground">{[s.repeat && "Giver besked hver gang", s.expiresDays > 0 && `udløber efter ${s.expiresDays} dage`].filter(Boolean).join(" · ")}</p>}
      <Button variant={recommended ? "primary" : "ghost"} className="mt-3 w-full rounded-full" icon={<BellPlus size={16} />} disabled={busy || !ok} onClick={onActivate}>{p.button}</Button>
    </li>
  );
}
