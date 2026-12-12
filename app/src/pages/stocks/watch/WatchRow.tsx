import { Bell, ChevronRight } from "lucide-react";
import { STATUS_LABEL, recentlyFired } from "@/features/stock-alert-form";
import type { ListScore } from "@/features/stock-ranking";
import { fmtPct, fmtPrice, shortName, toneOf, type StockView } from "@/features/stock-view";
import type { StockAlert, WatchItem } from "@/services/schemas-stock-watch";
import { ScoreBadge } from "../ScoreBadge";
import { markOf } from "@/features/stock-marks";
import { MarkIcons } from "../MarkButtons";
import { ReportBadge } from "./OwnedReport";

/** Én aktie på watchlisten: score, status, alarmer (udløst = gul klokke), anbefaling fra seneste analyse og kurs. */
export function WatchRow({ w, v, alerts, score, today, onOpen }: { w: WatchItem; v: StockView | null; alerts: readonly StockAlert[]; score?: ListScore; today: string; onOpen: () => void }) {
  const active = alerts.filter((a) => a.active).length, fired = alerts.some((a) => recentlyFired(a, today));
  const sub = [STATUS_LABEL[w.status], w.status === "ejer" && w.report_muted ? "rapport slået fra" : "", score?.recommendation, w.note].filter(Boolean).join(" · ");
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-accent/40">
        {score && <ScoreBadge s={score} />}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-medium"><span className="truncate">{v ? shortName(v.chart) : w.name || w.symbol}</span><MarkIcons m={markOf(w)} />{w.status === "ejer" && !w.report_muted && w.report?.level !== "ok" && <ReportBadge r={w.report} />}
            {active > 0 && <span className={`inline-flex shrink-0 items-center gap-0.5 text-xs ${fired ? "text-warning" : "text-muted-foreground"}`} aria-label={`${active} ${active === 1 ? "alarm" : "alarmer"}${fired ? ", gav besked for nylig" : ""}`}><Bell size={12} className={fired ? "fill-current" : ""} />{active}</span>}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{sub}</span>
        </span>
        {v && <span className="shrink-0 text-right"><span className="block text-sm num">{fmtPrice(v.stats.price, v.chart.currency)}</span><span className={`block text-xs num ${toneOf(v.stats.change1d)}`}>{fmtPct(v.stats.change1d)}</span></span>}
        <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </li>
  );
}
