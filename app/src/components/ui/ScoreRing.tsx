import { useCountUp } from "@/lib/use-count-up";

/** Cirkulær ringmåler 0–100: tegnes ind fra 0, tallet tæller op, og farven følger tonen (grøn/gul/rød). */
export function ScoreRing({ score, tone, word, size = 112, label = "Økonomisk score" }: { score: number; tone: "good" | "warn" | "bad"; word: string; size?: number; label?: string }) {
  const r = 50, c = 2 * Math.PI * r, s = Math.max(0, Math.min(100, score));
  const shown = Math.round(useCountUp(s));
  const color = tone === "good" ? "var(--color-success)" : tone === "warn" ? "var(--color-warning)" : "var(--color-destructive)";
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`${label} ${score} af 100 – ${word}`} className="shrink-0">
      <circle cx="60" cy="60" r={r} fill="none" style={{ stroke: "var(--color-border)" }} strokeWidth="10" />
      <circle cx="60" cy="60" r={r} fill="none" style={{ stroke: color, filter: `drop-shadow(0 0 6px color-mix(in oklch, ${color} 45%, transparent))`, ["--bb-len" as string]: `${c}` }}
        strokeWidth="10" strokeLinecap="round" className="bb-draw" strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - s / 100)} transform="rotate(-90 60 60)" />
      <text x="60" y="64" textAnchor="middle" fontSize="32" fontWeight="700" style={{ fill: "var(--color-foreground)", fontFamily: "var(--font-display)" }}>{shown}</text>
      <text x="60" y="84" textAnchor="middle" fontSize="11" style={{ fill: color }}>{word}</text>
    </svg>
  );
}
