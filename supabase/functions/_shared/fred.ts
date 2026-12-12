/**
 * Amerikanske og globale markedstal fra FRED (Federal Reserve Bank of St. Louis – åbent, uden nøgle).
 * FRED tillader ikke kald direkte fra browseren (ingen CORS), så funktionen `markets` henter dem.
 * Kun disse faste serier kan hentes – funktionen er ikke en åben proxy. Rene funktioner (testes i app/).
 */
export interface FredSpec { id: string; params?: Record<string, string> }

export const FRED_SERIES: Record<string, FredSpec> = {
  fedRate: { id: "FEDFUNDS" },                                           // Fed-renten, månedsgennemsnit
  usCpi: { id: "CPIAUCSL", params: { transformation: "pc1" } },          // amerikansk inflation, år/år
  us10y: { id: "GS10" },                                                 // 10-årig amerikansk statsrente
  sp500: { id: "SP500", params: { fq: "Monthly", fam: "avg" } },         // S&P 500, månedsgennemsnit
  omxDk: { id: "NASDAQNQDK", params: { fq: "Monthly", fam: "avg" } },    // Nasdaq Denmark-aktieindeks
  fedBal: { id: "WALCL", params: { fq: "Monthly", fam: "eop" } },        // Fed's balance (QE/QT), mio. dollar
};

export const fredUrl = (s: FredSpec, from: string) =>
  `https://fred.stlouisfed.org/graph/fredgraph.csv?${new URLSearchParams({ id: s.id, cosd: from, ...s.params })}`;

/** Startdato for hentning: 61 måneder tilbage (samme som tallene fra Danmarks Statistik). */
export function fredFrom(today: Date): string {
  const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 61, 1));
  return d.toISOString().slice(0, 10);
}

/** "observation_date,FEDFUNDS\n2026-11-01,3.88" → [{ p: "2026M11", v: 3.88 }]. Manglende værdier ("." eller tom) springes over. */
export function parseFredCsv(text: string): { p: string; v: number }[] {
  const out: { p: string; v: number }[] = [];
  for (const line of text.trim().split(/\r?\n/).slice(1)) {
    const [date, raw] = line.split(",");
    const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(date?.trim() ?? "");
    const v = Number(raw?.trim());
    if (!m || !raw || raw.trim() === "." || raw.trim() === "" || !Number.isFinite(v)) continue;
    out.push({ p: `${m[1]}M${m[2]}`, v });
  }
  return out.sort((a, b) => a.p.localeCompare(b.p));
}
