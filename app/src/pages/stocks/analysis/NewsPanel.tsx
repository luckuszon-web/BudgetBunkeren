import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { AreaScore } from "@/features/stock-score";
import type { AiStock, StockNews } from "@/services/schemas-stocks";

const IMPACT = { positiv: "text-success", negativ: "text-destructive", neutral: "text-muted-foreground" } as const;

/** 2. Nyheder: de seneste overskrifter (Yahoo Finance) – med AI'ens vurdering af betydning, når den findes. */
export function NewsPanel({ news, ai, area }: { news: StockNews[]; ai?: AiStock["news"]; area?: AreaScore }) {
  const tag = (title: string) => ai?.find((n) => n.title.slice(0, 40).toLowerCase() === title.slice(0, 40).toLowerCase());
  return (
    <Card title="2. Nyheder og begivenheder" action={area?.score != null ? <span className="text-sm font-semibold num">{area.score}/100</span> : undefined}>
      {!news.length ? <p className="text-sm text-muted-foreground">Ingen nyheder fundet.</p> : (
        <ul className="space-y-2.5">
          {news.map((n) => { const t = tag(n.title); return (
            <li key={n.title} className="text-sm">
              <p className="text-xs text-muted-foreground num">{n.date} · {n.publisher}{t && <> · <span className={IMPACT[t.impact]}>{t.impact}</span> · {t.horizon === "lang" ? "langsigtet" : "kortsigtet"} · {t.kind}</>}</p>
              {n.link ? <a href={n.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 hover:underline">{n.title}<ExternalLink size={12} className="mt-1 shrink-0 text-muted-foreground" aria-hidden /></a> : <p>{n.title}</p>}
            </li>
          ); })}
        </ul>
      )}
      {area?.text && <p className="mt-3 text-sm">{area.text}</p>}
      <p className="mt-2 text-xs text-muted-foreground">Kun overskrifter fra Yahoo Finance – læs artiklen, før du handler på en nyhed.</p>
    </Card>
  );
}
