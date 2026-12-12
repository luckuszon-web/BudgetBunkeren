import { Card } from "@/components/ui/Card";
import { fmtPrice } from "@/features/stock-view";
import type { Technical } from "@/features/stock-technical";
import type { StockChart } from "@/services/stocks-repository";
import { IndicatorCharts } from "./IndicatorCharts";

const TONE = { pos: "text-success", neg: "text-destructive", neutral: "text-muted-foreground" } as const;
const TREND = { op: "Optrend", ned: "Nedtrend", blandet: "Blandet trend" } as const;

/** 1. Teknisk analyse: de fem indikatorer samlet i én pointmodel (beregnet i appen). */
export function TechnicalPanel({ chart, tech }: { chart: StockChart; tech: Technical }) {
  return (
    <Card title="1. Teknisk analyse" action={<span className="text-sm font-semibold num">{tech.score}/100</span>}>
      <p className="mb-3 text-sm text-muted-foreground">{TREND[tech.trend]} · kurs pr. {tech.date}. Beregnet af appen ud fra lukkekurser.</p>
      <IndicatorCharts chart={chart} />
      <ul className="mt-4 space-y-3">
        {tech.items.map((i) => (
          <li key={i.id}>
            <div className="flex items-baseline justify-between gap-2"><b className={`text-sm ${TONE[i.tone]}`}>{i.title}</b><span className="text-xs text-muted-foreground num">{i.points}/{i.max} point</span></div>
            <p className="text-sm text-muted-foreground">{i.text}</p>
          </li>
        ))}
      </ul>
      {(tech.levels.support.length > 0 || tech.levels.resistance.length > 0) && (
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">Støtte (tidligere bunde)</dt><dd className="num">{tech.levels.support.map((v) => fmtPrice(v)).join(" · ") || "–"}</dd></div>
          <div className="rounded-xl bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">Modstand (tidligere toppe)</dt><dd className="num">{tech.levels.resistance.map((v) => fmtPrice(v)).join(" · ") || "–"}</dd></div>
        </dl>
      )}
    </Card>
  );
}
