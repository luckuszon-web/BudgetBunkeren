import { useState } from "react";
import { AlertOctagon, AlertTriangle, HelpCircle, Tag, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/Card";
import type { Insight } from "@/features/insights";
import { useTxSheet } from "@/features/tx-sheet";

const ICON: Record<Insight["kind"], LucideIcon> = {
  "over-budget": AlertOctagon, "near-budget": AlertTriangle, up: TrendingUp, down: TrendingDown, price: Tag, uncategorized: HelpCircle,
};
const TONE: Record<Insight["tone"], string> = { bad: "text-destructive", warn: "text-warning", good: "text-success", info: "text-primary" };

/** Advarsler og indsigter: budgetter, afvigelser mod forrige måned, prisstigninger, manglende kategorier. */
export function InsightsCard({ insights }: { insights: Insight[] }) {
  const [all, setAll] = useState(false), sheet = useTxSheet();
  const shown = all ? insights : insights.slice(0, 4);
  return (
    <Card title="Advarsler og indsigter">
      {!insights.length ? <p className="text-sm text-muted-foreground">Ingen advarsler – alt ser roligt ud. 👍</p> : (
        <ul className="divide-y divide-border">
          {shown.map((i) => {
            const Icon = ICON[i.kind];
            // Tryk: se posteringerne bag indsigten (kategori, fast udgift eller dem uden kategori)
            const q = i.categoryId ? { title: i.label ?? "Posteringer", categoryIds: [i.categoryId] }
              : i.fixedKey ? { title: i.label ?? "Fast udgift", keys: [i.fixedKey], range: "12m" as const } : i.kind === "uncategorized" ? { title: "Uden kategori", categoryIds: ["none"] } : null;
            const to = !q && i.kind.endsWith("budget") ? "/budget" : null;
            const body = <><Icon size={18} className={`mt-0.5 shrink-0 ${TONE[i.tone]}`} /><span className="text-sm">{i.text}</span></>;
            return (
              <li key={i.id} className="py-2.5 first:pt-0 last:pb-0">
                {q ? <button type="button" onClick={() => sheet.open(q)} className="flex w-full gap-3 text-left hover:underline">{body}</button>
                  : to ? <Link to={to} className="flex gap-3 hover:underline">{body}</Link> : <div className="flex gap-3">{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {insights.length > 4 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 text-sm font-medium text-primary">
          {all ? "Vis færre" : `Vis ${insights.length - 4} mere`}
        </button>
      )}
    </Card>
  );
}
