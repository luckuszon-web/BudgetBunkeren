import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CandlestickChart, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFinance } from "@/features/finance-store";
import { macroLines } from "@/features/macro";
import { personalCards, salaryGrowth } from "@/features/macro-personal";
import { macroSummary } from "@/features/macro-summary";
import { useResource, useServices } from "@/features/services-context";
import { todayIso } from "@/lib/today";
import { MacroChain } from "./MacroChain";
import { MacroGlossary } from "./MacroGlossary";
import { MacroKeyCards } from "./MacroKeyCards";
import { MacroPersonal } from "./MacroPersonal";
import { MacroSummaryCard } from "./MacroSummaryCard";
import { MacroExplain } from "./MacroExplain";
import { macroSnapshot } from "@/features/macro-advisor";

const h2 = "mb-2 mt-6 text-base font-semibold";
const when = (iso: string) => new Date(iso).toLocaleString("da-DK", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Samfundsøkonomi: nøgletal, hvad de betyder for dig, og kæden fra Nationalbanken ud i økonomien. */
export function MacroPage() {
  const { derived, user } = useFinance();
  const { macro } = useServices();
  const data = useResource((s) => s.macro.load());
  const plan = useResource((s) => s.plan.fetchPlan(user?.id ?? "").catch(() => null), [user?.id]);
  const [busy, setBusy] = useState(false);
  const lines = useMemo(() => (data.data ? macroLines(data.data) : null), [data.data]);
  const summary = useMemo(() => (lines ? macroSummary(lines) : null), [lines]);
  const snapshot = useMemo(() => (lines ? macroSnapshot(lines, summary) : null), [lines, summary]);
  const cards = useMemo(() => (lines ? personalCards(lines, { salaryGrowth: derived ? salaryGrowth(derived, todayIso()) : null, assets: plan.data?.assets ?? null }) : []), [lines, derived, plan.data]);
  const refresh = async () => { setBusy(true); try { data.setData(await macro.load(true)); } catch { /* beholder de gamle tal */ } finally { setBusy(false); } };

  return (
    <>
      <PageHeader title="Samfundsøkonomi" subtitle="Renter, priser, boliger og job – og hvad det betyder for dig"
        action={<Link to="/aktier" className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm"><CandlestickChart size={16} /> Aktier</Link>} />
      {data.error && !data.data && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{data.error}</p>}
      {!lines ? (!data.error && <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-32" />)}</div>) : (
        <>
          {summary && <MacroSummaryCard s={summary} />}
          {snapshot && <MacroExplain key={snapshot.tal.length + (data.data?.fetchedAt ?? "")} snapshot={snapshot} />}
          <MacroKeyCards lines={lines} />
          <h2 className={h2}>Hvad betyder det for dig?</h2>
          <MacroPersonal cards={cards} />
          <h2 className={h2}>Kæden: fra centralbankerne til din pengepung</h2>
          <p className="mb-3 text-sm text-muted-foreground">Renten sættes af ECB og Nationalbanken og breder sig ned gennem økonomien. Tryk på et led for at se forklaring og udvikling de seneste 5 år.</p>
          <MacroChain lines={lines} />
          <h2 className={h2}>Ordbog</h2>
          <MacroGlossary />
          <p className="mt-4 text-xs text-muted-foreground">
            Kilder: Danmarks Statistik og Nationalbanken (statistikbanken.dk), ECB (data.ecb.europa.eu) og Federal Reserve Bank of St. Louis (FRED). Hentet {when(data.data!.fetchedAt)}.
            {data.data!.failed.length > 0 && ` ${data.data!.failed.length} tal kunne ikke hentes – viser de seneste gemte.`} Tallene opdateres månedligt eller kvartalsvis.
          </p>
          <button type="button" onClick={() => void refresh()} disabled={busy} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            <RefreshCw size={14} className={busy ? "animate-spin" : ""} />Hent nyeste tal
          </button>
        </>
      )}
    </>
  );
}
