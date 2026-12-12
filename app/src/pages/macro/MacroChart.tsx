import { AxisChart } from "@/components/charts/AxisChart";
import { PALETTE } from "@/components/charts/palette";
import { fmtUnit, periodLabel, type Line } from "@/features/macro";

/** Én eller flere tidsserier i samme graf (fælles tidsakse). */
export function MacroChart({ lines, height = 170 }: { lines: Line[]; height?: number }) {
  const shown = lines.filter((l) => l.points.length);
  if (!shown.length) return <p className="text-xs text-muted-foreground">Ingen tal lige nu.</p>;
  const periods = [...new Set(shown.flatMap((l) => l.points.map((p) => p.p)))].sort();
  const unit = shown[0]!.unit;
  // Årstal ved hvert årsskifte (januar / 1. kvartal)
  const ticks = periods.flatMap((p, i) => (p.endsWith("M01") || p.endsWith("K1") ? [{ i, label: p.slice(0, 4) }] : []));
  return (
    <AxisChart labels={periods.map(periodLabel)} ticks={ticks} height={height} fmt={(v) => fmtUnit(v, unit)}
      series={shown.map((l, i) => { const m = new Map(l.points.map((p) => [p.p, p.v])); return { name: l.name, color: PALETTE[i]!, values: periods.map((p) => m.get(p) ?? null) }; })} />
  );
}

/** Lille graf uden akser til nøgletalskortene. */
export function Spark({ line, n = 24 }: { line: Line; n?: number }) {
  const pts = line.points.slice(-n);
  if (pts.length < 2) return null;
  const vals = pts.map((p) => p.v), min = Math.min(...vals), max = Math.max(...vals), W = 100, H = 28;
  const d = vals.map((v, i) => `${i ? "L" : "M"}${((i / (vals.length - 1)) * W).toFixed(1)},${(H - 2 - ((v - min) / (max - min || 1)) * (H - 4)).toFixed(1)}`).join("");
  return <svg viewBox={`0 0 ${W} ${H}`} className="h-7 w-full" preserveAspectRatio="none" aria-hidden><path d={d} fill="none" style={{ stroke: "var(--color-chart-1)" }} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>;
}
