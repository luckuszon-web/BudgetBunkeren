import { ChevronRight } from "lucide-react";
import type { Mark } from "@/features/stock-marks";
import { MarkIcons } from "./MarkButtons";
import type { ScreenItem } from "@/features/screen-items";
import { fmtPct, fmtPrice, shortName, toneOf } from "@/features/stock-view";
import { ScoreBadge } from "./ScoreBadge";

const x = (v: number) => v.toLocaleString("da-DK", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

/** Én aktie i Find aktier: score, navn, trend/volumen og kurs. */
export function ScreenItemRow({ it, mark, onOpen }: { it: ScreenItem; mark?: Mark; onOpen: () => void }) {
  const hot = it.volRatio != null && it.volRatio >= 1.5;
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-accent/40">
        <ScoreBadge s={it.score} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-medium"><span className="truncate">{shortName(it)}</span>
            <MarkIcons m={mark} /></span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate">{it.symbol} · {it.trend === "op" ? "optrend" : it.trend === "ned" ? "nedtrend" : "blandet trend"}</span>
            {hot && <span className="shrink-0 rounded-full bg-warning/15 px-1.5 font-medium text-warning num">vol. {x(it.volRatio!)}×</span>}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm num">{fmtPrice(it.price, it.currency)}</span>
          <span className={`block text-xs num ${toneOf(it.change1d)}`}>{fmtPct(it.change1d)}</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </li>
  );
}
