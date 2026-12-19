import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Sparkles, Target, Trophy } from "lucide-react";
import { BusyPanel } from "@/components/ui/BusyPanel";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BEST_BUY, findBestBuy, rankBuys, type BestBuyProgress } from "@/features/best-buy";
import { useServices } from "@/features/services-context";
import { fmtPrice } from "@/features/stock-view";
import { todayIso } from "@/lib/today";

const KEY = "bb-best-buy";
type Last = { date: string; symbols: string[]; source: string; scanned: number };
const readLast = (): Last | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; } };

/** Knap på Aktier: scan → AI-analyse af de stærkeste kandidater → den aktie, der står stærkest lige nu (eller "ingen klare køb"). */
export function BestBuyCard() {
  const sv = useServices();
  const [last, setLast] = useState<Last | null>(readLast);
  const [p, setP] = useState<BestBuyProgress | null>(null), [error, setError] = useState<string | null>(null);
  const saved = sv.stockAnalysis.list(), list = last ? saved.filter((a) => last.symbols.includes(a.symbol)) : [];
  const { best, ranked } = rankBuys(list);
  const run = async () => {
    setError(null); setP({ step: "scan", done: 0, total: 1 });
    try {
      const r = await findBestBuy(sv, todayIso(), setP);
      if (r.failed.length) setError(`${r.failed.join(", ")} kunne ikke vurderes: ${r.firstError}`);
      const l = { date: r.date, symbols: r.ranked.map((x) => x.a.symbol), source: r.source, scanned: r.scanned };
      try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* ok */ }
      setLast(l);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setP(null); }
  };

  if (p) return (
    <BusyPanel key={p.step + p.done} title={p.step === "scan" ? "Scanner aktierne …" : `AI vurderer ${p.current || "kandidaterne"} (${Math.min(p.done + 1, p.total)} af ${p.total})`}
      progress={p.step === "scan" ? undefined : p.total ? p.done / p.total : 1}
      steps={p.step === "scan" ? [[0, "Henter nattens scanning"], [5, "Finder de stærkeste kandidater"]] : [[0, "Henter kurser, regnskab og nyheder"], [10, "AI læser tallene"], [40, "AI skriver vurderingerne"]]}
      note={`De ${BEST_BUY.candidates} stærkeste vurderes én ad gangen – typisk 1 minut pr. aktie.`} />
  );
  const a = best?.a, z = a?.ai.buyZone, zone = z && z.low > 0 && z.high > 0 ? `${fmtPrice(Math.min(z.low, z.high))}–${fmtPrice(Math.max(z.low, z.high), a!.currency)}` : null;
  return (
    <Card className="mt-4 border-primary/40">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Trophy size={17} /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">Find bedste køb nu</h2>
          <p className="text-xs text-muted-foreground">Scanner aktierne, lader AI'en lave den fulde analyse på de {BEST_BUY.candidates} stærkeste og viser den, der står stærkest lige nu.</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {last && list.length > 0 && (best ? (
        <div className="mt-4 rounded-xl bg-primary/10 p-3">
          <p className="text-xs text-muted-foreground">Mest interessant lige nu · {last.date}</p>
          <div className="mt-1 flex items-baseline justify-between gap-2"><p className="font-display text-lg font-semibold">{a!.name}</p><p className="text-sm font-semibold num">{best.total}/100 · {a!.ai.recommendation}</p></div>
          {zone && <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm"><Target size={14} className="text-primary" aria-hidden />Købszone <b className="num">{zone}</b>{best.inZone && <span className="text-xs text-success">(kursen var i zonen ved vurderingen)</span>}</p>}
          <p className="mt-2 text-sm">{a!.ai.thesis || a!.ai.summary}</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">{best.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          {best.warnings.map((w) => <p key={w} className="mt-2 flex gap-1.5 text-xs"><AlertTriangle size={14} className="shrink-0 text-warning" aria-hidden />{w}</p>)}
          <Link to="/aktier/analyse" search={{ s: a!.symbol }} className="mt-3 inline-block text-sm font-medium text-primary">Se hele analysen →</Link>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm">Ingen klare køb lige nu ({last.date}): ingen af kandidaterne fik "Køb" eller "Stærkt køb" med en samlet score på mindst {BEST_BUY.minScore}. Det er også et svar – vent hellere end at købe for købets skyld.</p>
      ))}
      {last && ranked.length > (best ? 1 : 0) && (
        <ul className="mt-3 divide-y divide-border text-sm">
          {ranked.filter((r) => r !== best).map((r) => (
            <li key={r.a.symbol}><Link to="/aktier/analyse" search={{ s: r.a.symbol }} className="flex justify-between gap-2 py-2"><span className="truncate">{r.a.name}</span><span className="shrink-0 text-muted-foreground num">{r.total}/100 · {r.a.ai.recommendation}</span></Link></li>
          ))}
        </ul>
      )}
      {last && <p className="mt-2 text-[11px] text-muted-foreground">Ud fra {last.source}.</p>}
      <Button className="mt-3" variant="primary" icon={<Sparkles size={16} />} onClick={() => void run()}>{last ? "Find igen" : "Find bedste køb nu"}</Button>
      <p className="mt-2 text-[11px] text-muted-foreground">Ikke en garanti eller personlig rådgivning – ingen analyse kan vide, om kursen stiger. Bruger AI-kald (ca. 1 pr. ny aktie; vurderinger under {BEST_BUY.freshDays} dage gamle genbruges).</p>
    </Card>
  );
}
