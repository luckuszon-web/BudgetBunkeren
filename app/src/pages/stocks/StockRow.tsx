import { ChevronRight } from "lucide-react";
import type { Mark } from "@/features/stock-marks";
import { MarkIcons } from "./MarkButtons";
import { ageText } from "@/features/stock-signals";
import type { ListScore } from "@/features/stock-ranking";
import { fmtPct, fmtPrice, shortName, toneOf, type StockView } from "@/features/stock-view";
import { ScoreBadge } from "./ScoreBadge";

/** Én aktie i en liste: navn, kurs, dagens udvikling og evt. mønstre. */
export function StockRow({ v, mark, onOpen, showSignals = true, score }: { v: StockView; mark?: Mark; onOpen: () => void; showSignals?: boolean; score?: ListScore }) {
  const s = v.stats, top = v.signals[0];
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-accent/40">
        {score && <ScoreBadge s={score} />}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-medium"><span className="truncate">{shortName(v.chart)}</span>
            <MarkIcons m={mark} />
            {showSignals && v.fresh <= 3 && <span className="shrink-0 rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold text-primary-foreground">NY</span>}
          </span>
          {showSignals && top ? (
            <span className={`block truncate text-xs ${top.tone === "caution" ? "text-warning" : "text-muted-foreground"}`}>{top.title}{v.signals.length > 1 ? ` +${v.signals.length - 1}` : ""} · {ageText(top.age)}</span>
          ) : <span className="block truncate text-xs text-muted-foreground">{v.chart.symbol} · 1 år {fmtPct(s.change1y)}</span>}
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm num">{fmtPrice(s.price, v.chart.currency)}</span>
          <span className={`block text-xs num ${toneOf(s.change1d)}`}>{fmtPct(s.change1d)}</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </li>
  );
}
