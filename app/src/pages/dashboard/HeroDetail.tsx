import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Money } from "@/components/ui/Money";
import type { HeroDetails, Part } from "@/features/hero-details";
import { useTxSheet } from "@/features/tx-sheet";
import { monthName } from "@/lib/today";

export type HeroKey = "income" | "upcoming" | "spent" | "saved";
const row = "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-primary-foreground/10";
const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", timeZone: "UTC" });

export function Parts({ parts, empty }: { parts: Part[]; empty: string }) {
  const sheet = useTxSheet();
  const [all, setAll] = useState(false), limit = all ? parts.length : 6;
  if (!parts.length) return <p className="px-2 text-sm opacity-80">{empty}</p>;
  return (
    <ul>
      {parts.slice(0, limit).map((p) => (
        <li key={p.id}><button type="button" className={row} onClick={() => sheet.open({ title: p.name, categoryIds: [p.id] })}>
          <span className="truncate">{p.name}</span><span className="flex shrink-0 items-center gap-1 num"><Money value={p.v} /><ChevronRight size={14} className="opacity-70" /></span>
        </button></li>
      ))}
      {parts.length > limit && <li><button type="button" className="px-2 pt-1 text-xs font-medium underline-offset-2 hover:underline" onClick={() => setAll(true)}>Vis {parts.length - limit} kategorier mere</button></li>}
    </ul>
  );
}

/** Udfoldet forklaring under et af de fire tal i "Til rådighed". Tryk på en linje → posteringerne. */
export function HeroDetail({ k, d }: { k: HeroKey; d: HeroDetails }) {
  const sheet = useTxSheet();
  const head = (t: string) => <p className="mb-1 px-2 text-xs font-medium opacity-80">{t}</p>;
  if (k === "income") {
    const i = d.income;
    return <>
      <p className="mb-1 flex justify-between px-2 text-xs font-medium opacity-80"><span>Kommet ind indtil nu</span><Money value={i.received} /></p>
      <Parts parts={i.parts} empty="Ingen indtægter denne måned endnu." />
      {i.months.length > 0 && <>
        <p className="mt-2 px-2 text-xs opacity-80">Appen regner med det højeste af det, der er kommet ind, og dit snit de seneste {i.months.length} måneder (<Money value={i.avg} />):</p>
        <ul className="mt-1 grid grid-cols-3 gap-2 px-2 text-xs">
          {i.months.map((x) => <li key={x.m} className="rounded-lg bg-primary-foreground/10 px-2 py-1"><span className="block opacity-80">{monthName(x.m, false)}</span><Money value={x.v} className="num font-medium" /></li>)}
        </ul>
      </>}
    </>;
  }
  if (k === "upcoming") return <>
    {head("Faste regninger, der ikke er trukket endnu i denne måned")}
    {!d.upcoming.length ? <p className="px-2 text-sm opacity-80">Alle faste regninger er betalt. 🎉</p> : (
      <ul>{d.upcoming.map((u) => (
        <li key={u.key}><button type="button" className={row} onClick={() => sheet.open({ title: u.name, keys: [u.key], range: "12m" })}>
          <span className="w-14 shrink-0 text-xs opacity-80">{fmt(u.date)}</span>
          <span className="min-w-0 flex-1 truncate">{u.name}{u.late && <span className="ml-1 text-xs opacity-80">(ventes)</span>}</span>
          <span className="flex shrink-0 items-center gap-1 num"><Money value={u.amount} /><ChevronRight size={14} className="opacity-70" /></span>
        </button></li>
      ))}</ul>
    )}
  </>;
  if (k === "spent") return <>{head("Brugt pr. kategori i denne måned")}<Parts parts={d.spent} empty="Intet brugt endnu." /></>;
  return <>{head("Overført til opsparing m.m. i denne måned")}<Parts parts={d.saved} empty="Intet sat til side endnu denne måned." /></>;
}
