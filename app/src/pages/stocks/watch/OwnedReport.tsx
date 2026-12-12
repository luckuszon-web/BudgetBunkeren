import { ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { Switch } from "@/components/ui/Switch";
import type { StockReport } from "@/services/schemas-stock-watch";

export const REPORT_LEVEL = {
  ok: { label: "Intet kritisk", cls: "bg-success/15 text-success", Icon: ShieldCheck },
  obs: { label: "Hold øje", cls: "bg-warning/15 text-warning", Icon: ShieldQuestion },
  kritisk: { label: "Kritisk", cls: "bg-destructive/15 text-destructive", Icon: ShieldAlert },
} as const;

/** Lille mærke i lister: niveauet fra seneste ugentlige rapport. */
export function ReportBadge({ r }: { r: StockReport | null }) {
  if (!r) return null;
  const L = REPORT_LEVEL[r.level];
  return <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-px text-[11px] font-semibold ${L.cls}`}><L.Icon size={11} aria-hidden />{L.label}</span>;
}

/** Ejede aktier: seneste ugentlige AI-rapport + slå rapporten til/fra for netop denne aktie. */
export function OwnedReport({ report, muted, onMute }: { report: StockReport | null; muted: boolean; onMute: (m: boolean) => void }) {
  const L = report ? REPORT_LEVEL[report.level] : null;
  return (
    <section className="mt-4 rounded-xl border border-border p-3" aria-label="Ugentlig rapport">
      <div className="flex items-center justify-between gap-3">
        <div><h3 className="text-sm font-semibold">Ugentlig AI-rapport</h3>
          <p className="text-xs text-muted-foreground">{muted ? "Slået fra for denne aktie" : "Hver lørdag morgen – besked, hvis noget er kritisk"}</p></div>
        <Switch checked={!muted} onChange={(on) => onMute(!on)} label="Ugentlig AI-rapport for denne aktie" />
      </div>
      {report && L ? (
        <div className={`mt-3 ${muted ? "opacity-60" : ""}`}>
          <p className="flex flex-wrap items-center gap-2 text-sm"><ReportBadge r={report} /><b>{report.headline}</b></p>
          {report.text && <p className="mt-1 text-sm text-muted-foreground">{report.text}</p>}
          {!!report.points.length && <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm">{report.points.map((p) => <li key={p}>{p}</li>)}</ul>}
          <p className="mt-1.5 text-xs text-muted-foreground">Rapport fra {report.date} · ikke en anbefaling</p>
        </div>
      ) : !muted && <p className="mt-2 text-xs text-muted-foreground">Den første rapport kommer på lørdag.</p>}
    </section>
  );
}
