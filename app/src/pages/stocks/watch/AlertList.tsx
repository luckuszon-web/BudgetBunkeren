import { Pencil, Sparkles, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/Switch";
import { PRIORITY_LABEL } from "@/features/stock-alert-form";
import type { StockAlert } from "@/services/schemas-stock-watch";
import { describeRule } from "../../../../../supabase/functions/_shared/stock-alerts.ts";

const dk = (iso: string) => new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short" });

/** Alarmerne på en aktie: slå til/fra, ret, slet. Viser hvornår den sidst gav besked. */
export function AlertList({ alerts, currency, onToggle, onEdit, onRemove }: {
  alerts: readonly StockAlert[]; currency: string; onToggle: (a: StockAlert) => void; onEdit: (a: StockAlert) => void; onRemove: (a: StockAlert) => void;
}) {
  if (!alerts.length) return <p className="text-sm text-muted-foreground">Ingen alarmer endnu.</p>;
  return (
    <ul className="divide-y divide-border rounded-xl border border-border">
      {alerts.map((a) => (
        <li key={a.id} className="flex items-start gap-2 p-3">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-medium">
              {a.source === "ai" && <Sparkles size={12} className="shrink-0 text-primary" aria-label="Foreslået af AI" />}
              <span className={a.active ? "" : "text-muted-foreground line-through"}>{a.title}</span>
              {a.priority !== "normal" && <span className={`shrink-0 rounded-full px-1.5 text-[10px] font-semibold ${a.priority === "hoej" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>{PRIORITY_LABEL[a.priority]}</span>}
            </p>
            <p className="text-xs text-muted-foreground">{describeRule(a.rule, currency)} · {a.repeat ? "hver gang" : "én gang"}</p>
            {a.purpose && <p className="text-xs text-muted-foreground">Formål: {a.purpose}</p>}
            {a.last_fired_at && <p className="text-xs text-warning">Gav besked {dk(a.last_fired_at)}</p>}
            {a.last_state?.stale && <p className="text-xs text-muted-foreground">Ingen nye kurser – tjekkes ikke lige nu.</p>}
          </div>
          <Switch checked={a.active} onChange={() => onToggle(a)} label={`${a.title} til/fra`} />
          <button type="button" onClick={() => onEdit(a)} aria-label={`Ret ${a.title}`} className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={15} /></button>
          <button type="button" onClick={() => onRemove(a)} aria-label={`Slet ${a.title}`} className="rounded-lg p-1.5 text-muted-foreground hover:text-destructive"><Trash2 size={15} /></button>
        </li>
      ))}
    </ul>
  );
}
