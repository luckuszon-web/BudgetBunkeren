import { Card } from "@/components/ui/Card";
import type { RiskMetrics } from "@/features/stock-risk";
import { fmtPct, toneOf } from "@/features/stock-view";
import { StatBox } from "./StatBox";

const x2 = (v: number | null) => (v == null ? "–" : v.toLocaleString("da-DK", { maximumFractionDigits: 2, minimumFractionDigits: 2 }));
const plain = (v: number | null) => (v == null ? "–" : fmtPct(v).replace(/^\+/, ""));

/** Risiko og afkast over tid: udsving, største fald, beta, relativ styrke mod indekset og årligt afkast (beregnet af appen). */
export function RiskCard({ risk: k }: { risk: RiskMetrics }) {
  const ix = k.index || "indekset";
  return (
    <Card title="Risiko og afkast over tid">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <StatBox label="Udsving (volatilitet)" value={plain(k.vol1y)} hint={k.vol1y == null ? "for lidt data" : k.vol1y < 0.2 ? "roligt – under 20 % om året" : k.vol1y < 0.4 ? "middel" : "meget svingende"} />
        <StatBox label="Største fald, 1 år" value={fmtPct(k.maxDd1y)} tone={toneOf(k.maxDd1y)} hint="fra top til bund" />
        <StatBox label={`Største fald, ${k.ddYears ? `${Math.round(k.ddYears)} år` : "historik"}`} value={fmtPct(k.maxDdAll)} tone={toneOf(k.maxDdAll)} hint="ugekurser" />
        <StatBox label={`Beta mod ${ix}`} value={x2(k.beta)} hint={k.beta == null ? "ukendt" : k.beta > 1.2 ? "svinger mere end markedet" : k.beta < 0.8 ? "svinger mindre end markedet" : "følger markedet"} />
        <StatBox label="Under højeste kurs" value={fmtPct(k.fromTopAll)} tone={toneOf(k.fromTopAll)} hint="i hele historikken" />
        <StatBox label="Stigende uger, 1 år" value={plain(k.upWeeks)} />
      </dl>
      <h3 className="mb-2 mt-4 text-sm font-semibold">Mod {ix} (procentpoint)</h3>
      <dl className="grid grid-cols-3 gap-2">
        <StatBox label="3 mdr." value={fmtPct(k.rel.m3)} tone={toneOf(k.rel.m3)} />
        <StatBox label="6 mdr." value={fmtPct(k.rel.m6)} tone={toneOf(k.rel.m6)} />
        <StatBox label="12 mdr." value={fmtPct(k.rel.m12)} tone={toneOf(k.rel.m12)} />
      </dl>
      <h3 className="mb-2 mt-4 text-sm font-semibold">Årligt kursafkast (uden udbytte)</h3>
      <dl className="grid grid-cols-3 gap-2">
        <StatBox label="3 år" value={fmtPct(k.cagr.y3)} tone={toneOf(k.cagr.y3)} />
        <StatBox label="5 år" value={fmtPct(k.cagr.y5)} tone={toneOf(k.cagr.y5)} />
        <StatBox label="10 år" value={fmtPct(k.cagr.y10)} tone={toneOf(k.cagr.y10)} />
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">Positivt tal mod {ix} = aktien har klaret sig bedre end markedet. Tidligere afkast er ingen garanti for fremtiden.</p>
    </Card>
  );
}
