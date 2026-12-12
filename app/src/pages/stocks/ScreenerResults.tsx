import type { Mark } from "@/features/stock-marks";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import type { ScreenItem } from "@/features/screen-items";
import { ScreenItemRow } from "./ScreenItemRow";

const LEVELS = [0, 55, 70, 85] as const;
const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-primary bg-primary text-primary-foreground font-medium" : "border-border bg-card text-foreground hover:bg-accent"}`;

/** Resultater med filtre, der virker med det samme (antal pr. niveau vises), "Vis flere" og forklaring, når intet passer. */
export function ScreenerResults({ all, scanned, watch, markOf, onOpen }: { all: readonly ScreenItem[]; scanned: number; watch: readonly string[]; markOf: (sym: string) => Mark; onOpen: (sym: string) => void }) {
  const [minScore, setMinScore] = useState(0), [uptrend, setUptrend] = useState(false), [hideWatched, setHideWatched] = useState(false), [volume, setVolume] = useState(false), [shown, setShown] = useState(30);
  const hot = (r: ScreenItem) => r.volRatio != null && r.volRatio >= 1.5;
  const base = all.filter((r) => (!uptrend || r.trend === "op") && (!volume || hot(r)) && (!hideWatched || !watch.includes(r.symbol)));
  const rows = base.filter((r) => r.score.value >= minScore), best = base[0]?.score.value ?? null;
  const reset = () => { setMinScore(0); setUptrend(false); setVolume(false); setHideWatched(false); };
  return (
    <>
      <h2 className="mb-2 mt-6 text-base font-semibold">Højeste scorer</h2>
      <div className="mb-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Mindste score">
        {LEVELS.map((v) => { const n = base.filter((r) => r.score.value >= v).length; return (
          <button key={v} type="button" role="radio" aria-checked={minScore === v} onClick={() => { setMinScore(v); setShown(30); }} className={chip(minScore === v)}>
            {v ? `${v}+` : "Alle"} <span className="num opacity-75">({n})</span>
          </button>); })}
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={uptrend} onClick={() => setUptrend(!uptrend)} className={chip(uptrend)}>Kun optrend <span className="num opacity-75">({all.filter((r) => r.trend === "op").length})</span></button>
        <button type="button" aria-pressed={volume} onClick={() => setVolume(!volume)} className={chip(volume)} title="Seneste dags volumen mindst 1,5 gange snittet af de 50 dage før">Høj volumen <span className="num opacity-75">({all.filter(hot).length})</span></button>
        <button type="button" aria-pressed={hideWatched} onClick={() => setHideWatched(!hideWatched)} className={chip(hideWatched)}>Skjul dem jeg følger</button>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">Viser {Math.min(shown, rows.length)} af {rows.length} · {scanned} aktier gennemgået</p>
      <Card className="p-0">
        {rows.length ? <ul className="divide-y divide-border">{rows.slice(0, shown).map((r) => (
          <ScreenItemRow key={r.symbol} it={r} mark={markOf(r.symbol)} onOpen={() => onOpen(r.symbol)} />
        ))}</ul> : (
          <div className="p-4 text-sm">
            <p className="text-muted-foreground">Ingen af de {base.length} aktier har {minScore} point eller mere lige nu{best != null ? ` – den højeste har ${best}` : ""}. Høje tekniske scorer er sjældne; prøv et lavere niveau eller flere lister.</p>
            <button type="button" onClick={reset} className="mt-2 font-medium text-primary underline">Nulstil filtre</button>
          </div>
        )}
      </Card>
      {rows.length > shown && <button type="button" onClick={() => setShown(shown + 30)} className="mt-2 w-full rounded-xl border border-border py-2 text-sm font-medium hover:bg-accent">Vis flere ({rows.length - shown} mere)</button>}
    </>
  );
}
