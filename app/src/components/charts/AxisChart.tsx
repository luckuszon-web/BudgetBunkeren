import { useEffect, useId, useRef, useState } from "react";

export interface AxisSeries { name: string; color: string; values: (number | null)[] }

/** "Pæne" værdier til hjælpelinjerne (fx 0, 1, 2, 3 eller 0, 2,5, 5). */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * 0.999; v += step) out.push(Math.round(v / step) * step);
  if (out[out.length - 1]! < max) out.push(out[out.length - 1]! + step);
  return out;
}

/** Grafens bredde i rigtige pixels, så teksten har normal størrelse på telefonen. */
function useWidth(fallback = 340) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => { if (el.clientWidth > 0) setW(el.clientWidth); };
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * Linjediagram med akser: vandrette hjælpelinjer med værdier, årstal på tidsaksen, prik på seneste punkt
 * og seneste værdi i forklaringen. Hold fingeren (eller musen) på grafen for at se tallene for en periode.
 */
export function AxisChart({ labels, ticks, series, height = 170, fmt }: {
  labels: string[]; ticks: { i: number; label: string }[]; series: AxisSeries[]; height?: number; fmt: (v: number) => string;
}) {
  const id = useId(), [ref, W] = useWidth(), [hover, setHover] = useState<number | null>(null);
  const H = height, P = { l: 2, r: 8, t: 18, b: 22 };
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const grid = niceTicks(Math.min(...all), Math.max(...all));
  const min = grid[0]!, max = grid[grid.length - 1]!;
  const x = (i: number) => P.l + (labels.length <= 1 ? 0 : (i / (labels.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - (v - min) / (max - min || 1)) * (H - P.t - P.b);
  const path = (vals: (number | null)[]) => vals.reduce((d, v, i) => (v == null ? d : d + `${d && vals[i - 1] != null ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`), "");
  const lastIdx = (vals: (number | null)[]) => vals.reduce<number>((a, v, j) => (v == null ? a : j), -1);
  // Kant i kortets farve om teksten, så kurverne ikke skærer igennem tallene
  const muted = { fill: "var(--color-muted-foreground)", stroke: "var(--color-card)", strokeWidth: 3, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };

  return (
    <div ref={ref} className="relative">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block touch-none select-none" role="img" aria-label={series.map((s) => s.name).join(", ")}
        onPointerDown={(e) => e.currentTarget.setPointerCapture?.(e.pointerId)}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((e.clientX - r.left) - P.l) / ((W - P.l - P.r) / Math.max(1, labels.length - 1)))))); }}
        onPointerLeave={() => setHover(null)} onPointerUp={(e) => { if (e.pointerType !== "mouse") setHover(null); }}>
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" style={{ stopColor: series[0]?.color, stopOpacity: 0.2 }} /><stop offset="1" style={{ stopColor: series[0]?.color, stopOpacity: 0 }} /></linearGradient></defs>
        {grid.map((g) => (
          <g key={g}>
            <line x1={P.l} x2={W - P.r} y1={y(g)} y2={y(g)} style={{ stroke: "var(--color-border)", strokeDasharray: g === 0 && min < 0 ? undefined : "3 4" }} strokeWidth={g === 0 && min < 0 ? 1.5 : 1} />
          </g>
        ))}
        {ticks.map((t) => (
          <g key={t.i}>
            <line x1={x(t.i)} x2={x(t.i)} y1={H - P.b} y2={H - P.b + 4} style={{ stroke: "var(--color-muted-foreground)" }} />
            <text x={Math.min(Math.max(x(t.i), 14), W - 16)} y={H - 5} textAnchor="middle" fontSize="11" style={muted}>{t.label}</text>
          </g>
        ))}
        {series.map((s, i) => {
          const d = path(s.values), last = lastIdx(s.values);
          return (
            <g key={s.name}>
              {series.length === 1 && last > 0 && <path d={`${d}L${x(last)},${y(Math.max(min, 0))}L${x(0)},${y(Math.max(min, 0))}Z`} fill={`url(#${id})`} />}
              <path d={d} fill="none" style={{ stroke: s.color }} strokeWidth={i === 0 ? 2.5 : 2} strokeLinejoin="round" strokeLinecap="round" />
              {last >= 0 && hover == null && <circle cx={x(last)} cy={y(s.values[last]!)} r="3.5" style={{ fill: s.color, stroke: "var(--color-card)" }} strokeWidth="1.5" />}
              {hover != null && s.values[hover] != null && <circle cx={x(hover)} cy={y(s.values[hover]!)} r="4" style={{ fill: s.color, stroke: "var(--color-card)" }} strokeWidth="1.5" />}
            </g>
          );
        })}
        {/* Værdierne på hjælpelinjerne tegnes efter kurverne, så de altid kan læses */}
        {grid.map((g) => <text key={g} x={P.l} y={y(g) - 4} fontSize="11" style={muted}>{fmt(g)}</text>)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} style={{ stroke: "var(--color-muted-foreground)" }} strokeWidth="1" />}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-border bg-card px-2 py-1 text-xs shadow" style={{ left: x(hover), transform: `translateX(${hover > labels.length / 2 ? "calc(-100% - 8px)" : "8px"})` }}>
          <b>{labels[hover]}</b>
          {series.map((s) => s.values[hover] != null && <div key={s.name} className="flex items-center gap-1 whitespace-nowrap"><i className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}: <b className="num">{fmt(s.values[hover]!)}</b></div>)}
        </div>
      )}
      <ul className="mt-1.5 flex flex-col gap-0.5 text-xs">
        {series.map((s) => { const l = lastIdx(s.values); return (
          <li key={s.name} className="flex items-center gap-1.5">
            <i className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="min-w-0 text-muted-foreground">{s.name}</span>
            {l >= 0 && <span className="num ml-auto shrink-0 whitespace-nowrap pl-2 font-semibold">{fmt(s.values[l]!)} <span className="font-normal text-muted-foreground">({labels[l]})</span></span>}
          </li>
        ); })}
      </ul>
    </div>
  );
}
