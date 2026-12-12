import { useMemo, useState } from "react";
import { ChevronRight, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Label, Select } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFinance } from "@/features/finance-store";
import { AREA_HINT, DEFAULT_PICKS, HOUSE_AREAS, HOUSE_TYPES, KOMMUNER, areaName, pickKey, pickName, validArea, type HousePick, type HouseType } from "@/features/house-prices";
import { fmtUnit, lastPoint, periodLabel, type Line } from "@/features/macro";
import { HOUSE_INFO, levelOf } from "@/features/macro-key-info";
import { useResource } from "@/features/services-context";
import type { HouseData } from "@/services/macro-repository";
import { FigureDialog } from "./FigureDialog";
import { MacroChart, Spark } from "./MacroChart";

const valid = (p: { area: string; type: string }): p is HousePick => validArea(p.area) && HOUSE_TYPES.some(([t]) => t === p.type);
const linesOf = (p: HousePick, d: HouseData): { yoy: Line; avg: Line; m2: Line } => ({
  yoy: { id: `${pickKey(p)}-yoy`, name: pickName(p), unit: "pct", points: d.yoy },
  avg: { id: `${pickKey(p)}-avg`, name: `Gennemsnitspris · ${pickName(p)}`, unit: "mio", points: d.avg },
  m2: { id: `${pickKey(p)}-m2`, name: `Pris pr. m² · ${pickName(p)}`, unit: "m2", points: d.m2 },
});
const SmallChart = ({ title, line }: { title: string; line: Line }) => line.points.length ? <div className="mt-3 rounded-xl bg-muted/50 p-2"><p className="mb-1 text-xs font-semibold">{title}</p><MacroChart lines={[line]} height={130} /></div> : null;

/** Boligpriser i landsdele/regioner: egne nøgletal pr. område og boligtype, sammenligning og forklaring. */
export function HousingSection() {
  const { state, actions } = useFinance();
  const saved = state.data?.prefs?.housePicks;
  const picks = useMemo(() => (saved ? saved.filter(valid) : DEFAULT_PICKS), [saved]);
  const keys = picks.map(pickKey).join(",");
  const res = useResource((s) => Promise.all(picks.map((p) => s.macro.house(p.area, p.type).catch(() => null))), [keys]);
  const [adding, setAdding] = useState(false), [area, setArea] = useState<string>("09"), [type, setType] = useState<HouseType>("0111"), [open, setOpen] = useState<string | null>(null);
  const save = (next: HousePick[]) => actions.setPrefs({ housePicks: next });
  const add = () => { const p = { area, type }; if (!picks.some((x) => pickKey(x) === pickKey(p))) save([...picks, p].slice(0, 12)); setAdding(false); };
  const rows = picks.map((p, i) => ({ p, d: res.data?.[i] ?? null }));
  const withData = rows.filter((r) => r.d?.yoy.length);
  const cur = rows.find((r) => pickKey(r.p) === open);

  return (
    <>
      <ul className="grid gap-2 sm:grid-cols-2" aria-label="Boligpriser">
        {rows.map(({ p, d }) => {
          const l = d ? linesOf(p, d) : null, avg = lastPoint(l?.avg.points), m2 = lastPoint(l?.m2.points), y = lastPoint(l?.yoy.points), lvl = levelOf(HOUSE_INFO, y?.v);
          const main = avg ? { pt: avg, unit: "mio" as const, line: l!.avg, what: "Gns. salgspris" } : m2 ? { pt: m2, unit: "m2" as const, line: l!.m2, what: "Pris pr. m²" } : null;
          return (
            <li key={pickKey(p)} className="flex items-stretch rounded-2xl border border-border bg-card">
              <button type="button" onClick={() => d && setOpen(pickKey(p))} disabled={!d} aria-label={`${pickName(p)} – se graf og forklaring`} className="min-w-0 flex-1 p-3 text-left">
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><span className="truncate">{pickName(p)}</span>{lvl && lvl !== "normal" && <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-label="ekstraordinært" />}<ChevronRight size={12} className="shrink-0" aria-hidden /></p>
                {res.loading && !d ? <Skeleton className="mt-1 h-10" /> : !d ? <p className="mt-1 text-sm text-muted-foreground">Kunne ikke hentes lige nu.</p> : <>
                  <p className="flex flex-wrap items-baseline gap-x-2"><span className="text-xl font-semibold num">{main ? fmtUnit(main.pt.v, main.unit) : "–"}</span>
                    {y && <span className={`text-sm num ${y.v > 0 ? "text-success" : y.v < 0 ? "text-destructive" : "text-muted-foreground"}`}>{fmtUnit(y.v, "pct", true)} på et år</span>}</p>
                  {avg && m2 && <p className="text-sm num text-muted-foreground">{fmtUnit(m2.v, "m2")}</p>}
                  {main && <Spark line={main.line} />}
                  <p className="text-[11px] text-muted-foreground">{main ? `${main.what} ${periodLabel(main.pt.p)}` : ""}</p>
                </>}
              </button>
              <button type="button" onClick={() => save(picks.filter((x) => pickKey(x) !== pickKey(p)))} aria-label={`Fjern ${pickName(p)}`} className="grid w-9 shrink-0 place-items-start pt-3 text-muted-foreground hover:text-foreground"><X size={15} /></button>
            </li>
          );
        })}
      </ul>
      {adding ? (
        <Card className="mt-2">
          <div className="grid grid-cols-2 gap-2">
            <Label text="Område"><Select value={area} onChange={(e) => setArea(e.target.value)}>
              <optgroup label="Landsdele og regioner">{HOUSE_AREAS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</optgroup>
              <optgroup label="Kommuner">{KOMMUNER.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</optgroup>
            </Select></Label>
            <Label text="Boligtype"><Select value={type} onChange={(e) => setType(e.target.value as HouseType)}>{HOUSE_TYPES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Select></Label>
          </div>
          {AREA_HINT[area] ? <p className="mt-1.5 text-xs text-muted-foreground">Omfatter bl.a. {AREA_HINT[area]}.</p>
            : KOMMUNER.some(([k]) => k === area) && <p className="mt-1.5 text-xs text-muted-foreground">For kommuner vises pris pr. m² (Finans Danmark). Ligger i {areaName(KOMMUNER.find(([k]) => k === area)![2])}.</p>}
          <div className="mt-2 flex gap-2"><Button variant="primary" onClick={add}>Tilføj</Button><Button onClick={() => setAdding(false)}>Annuller</Button></div>
        </Card>
      ) : picks.length < 12 && <button type="button" onClick={() => setAdding(true)} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary"><Plus size={15} />Tilføj område eller boligtype</button>}
      {withData.length >= 2 && (
        <Card className="mt-3"><h3 className="mb-1 text-sm font-semibold">Sammenlign: stigning på et år</h3>
          <MacroChart lines={withData.slice(0, 5).map(({ p, d }) => linesOf(p, d!).yoy)} />
        </Card>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Gennemsnitspris (almindelig fri handel) fra Danmarks Statistik – kun landsdele og regioner. Pris pr. m² (realiserede handler) fra Finans Danmark – også kommuner; for kommuner er stigningen beregnet ud fra m²-prisen. Begge påvirkes af, hvilke boliger der er solgt i kvartalet.</p>
      {cur?.d && <FigureDialog title={pickName(cur.p)} lines={[linesOf(cur.p, cur.d).yoy]} info={HOUSE_INFO} onClose={() => setOpen(null)}
        extra={<><SmallChart title="Gennemsnitlig salgspris" line={linesOf(cur.p, cur.d).avg} /><SmallChart title="Pris pr. m² (realiserede handler)" line={linesOf(cur.p, cur.d).m2} /></>} />}
    </>
  );
}
