/** Et kompakt øjebliksbillede af samfundstallene til AI (rådgiveren og "Forklar mig det"). Kun offentlige tal – intet personligt. */
import { fmtUnit, lastPoint, periodLabel, shiftPeriod, yearChange, type Line } from "./macro";
import type { MacroSummary } from "./macro-summary";

const IDS = ["policy", "ecbRate", "spread", "cpi", "euCpi", "food", "realPolicy", "mortVar", "mortFix", "realFix", "de10y", "bankLend", "bankDep",
  "m1g", "lendg", "mult", "houseKbh", "houseDk", "confidence", "unemp", "gdp", "wage", "realWage", "forced", "bankrupt",
  "fedRate", "usCpi", "us10y", "fedBalG", "omxDkG", "sp500G", "usd"];

export function macroSnapshot(lines: Record<string, Line>, summary: MacroSummary | null) {
  const tal = IDS.flatMap((id) => {
    const l = lines[id], last = lastPoint(l?.points);
    if (!l || !last) return [];
    const c = yearChange(l.points), half = l.points.find((p) => p.p === shiftPeriod(last.p, last.p[4] === "K" ? -2 : -6));
    const unit = l.unit === "pct" ? "pp" : l.unit;
    return [{ navn: l.name, seneste: fmtUnit(last.v, l.unit), periode: periodLabel(last.p),
      for_et_halvt_år_siden: half ? fmtUnit(half.v, l.unit) : null, ændring_på_et_år: c == null ? null : fmtUnit(c, unit, true) }];
  });
  return {
    vurdering: summary && { overskrift: summary.headline, områder: summary.points.map((p) => ({ område: p.label, status: p.tone, tekst: p.text })) },
    tal,
  };
}
export type MacroSnapshot = ReturnType<typeof macroSnapshot>;
