/**
 * Samfundsøkonomiske nøgletal. Alle kilder er åbne og uden nøgle, og ingen personlige data sendes med:
 * - Danmarks Statistik (api.statbank.dk, også Nationalbankens tal) og ECB (data-api.ecb.europa.eu) hentes direkte fra browseren.
 * - FRED (USA + aktieindeks) hentes via serverfunktionen `markets` (`remote`), da FRED ikke tillader kald fra browseren.
 * - Kvadratmeterpriser (Finans Danmark) hentes via `markets {action:"housem2"}` (`m2Remote`) – kun områdekode og boligtype sendes.
 * Gemmes på enheden, så siden virker offline.
 */
import { z } from "zod";
import { FD_TYPE, fdArea, isKommune, type HouseType } from "@/features/house-prices";

export type DstId = "policy" | "cpi" | "food" | "eur" | "m1" | "m3" | "lending" | "base" | "mortVar" | "mortFix"
  | "bankLend" | "bankDep" | "houseKbh" | "houseDk" | "confidence" | "unemp" | "gdp" | "wage" | "forced" | "bankrupt";
export type EcbId = "ecbRate" | "euCpi" | "de10y" | "usdEur";
/** Samme navne som FRED_SERIES i supabase/functions/_shared/fred.ts. */
export type FredId = "fedRate" | "usCpi" | "us10y" | "sp500" | "omxDk" | "fedBal";
export type MacroId = DstId | EcbId | FredId;

interface Spec { table: string; q: Record<string, string>; n: number }
const M = 61, Q = 21;   // 5 år + 1 periode tilbage (måned/kvartal)

/** Præcis hvilke tal der hentes (tabel + værdier). Se tabellerne på statistikbanken.dk. */
export const MACRO_SPECS: Record<DstId, Spec> = {
  policy: { table: "DNRENTM", q: { INSTRUMENT: "OIBNAA", LAND: "DK", OPGOER: "E" }, n: M },
  cpi: { table: "PRIS01", q: { VAREGR: "000000", ENHED: "300" }, n: M },
  food: { table: "PRIS01", q: { VAREGR: "011", ENHED: "300" }, n: M },
  eur: { table: "DNVALM", q: { VALUTA: "EUR", KURTYP: "KBH", OPGOER: "A" }, n: M },
  m1: { table: "DNMNOGL", q: { AKTP: "M1MFI", SEKTORNAT: "1000A1" }, n: M },
  m3: { table: "DNMNOGL", q: { AKTP: "M3MFI", SEKTORNAT: "1000A1" }, n: M },
  lending: { table: "DNMNOGL", q: { AKTP: "AL00MFIEXDN", SEKTORNAT: "1000A1" }, n: M },
  base: { table: "DNSNB1", q: { SPECNAT: "I", INSTRUMENT: "MRP" }, n: M },
  mortVar: { table: "DNRNURI", q: { DATA: "AL51EFFR", INDSEK: "1400", VALUTA: "Z01", "LØBETID1": "ALLE", RENTFIX: "M1A", LAANSTR: "ALLE" }, n: M },
  mortFix: { table: "DNRNURI", q: { DATA: "AL51EFFR", INDSEK: "1400", VALUTA: "Z01", "LØBETID1": "ALLE", RENTFIX: "S10A", LAANSTR: "ALLE" }, n: M },
  bankLend: { table: "MPK18", q: { SEKTOR: "S14", "UDINDLÅN": "UDLÅN" }, n: Q },
  bankDep: { table: "MPK18", q: { SEKTOR: "S14", "UDINDLÅN": "INDLÅN" }, n: Q },
  houseKbh: { table: "EJ56", q: { "OMRÅDE": "01", EJENDOMSKATE: "2103", TAL: "310" }, n: Q },
  houseDk: { table: "EJ56", q: { "OMRÅDE": "000", EJENDOMSKATE: "0111", TAL: "310" }, n: Q },
  confidence: { table: "FORV1", q: { INDIKATOR: "F1" }, n: M },
  unemp: { table: "AUP01", q: { "OMRÅDE": "000", ALDER: "TOT", "KØN": "TOT" }, n: M },
  gdp: { table: "NKN1", q: { TRANSAKT: "B1GQK", PRISENHED: "L_V", "SÆSON": "Y" }, n: Q },
  wage: { table: "SBLON2", q: { ARBFUNK: "TOT", SEKTOR: "1000", VARIA1: "215" }, n: Q },
  forced: { table: "TVANG1", q: { TYPE: "5520010001" }, n: M },
  bankrupt: { table: "KONK3", q: { "BNØGLE": "006" }, n: M },
};
const DST_IDS = Object.keys(MACRO_SPECS) as DstId[];

/** ECB's statistik (serienøgler fra data.ecb.europa.eu). `steps` = rentebeslutninger (kun datoer, hvor renten ændres). */
export const ECB_SPECS: Record<EcbId, { key: string; steps?: true }> = {
  ecbRate: { key: "FM/B.U2.EUR.4F.KR.DFR.LEV", steps: true },   // ECB's indlånsrente
  euCpi: { key: "HICP/M.U2.N.000000.4D0.ANR" },                 // inflation i euroområdet, år/år
  de10y: { key: "IRS/M.DE.L.L40.CI.0000.EUR.N.Z" },             // tysk 10-årig statsrente
  usdEur: { key: "EXR/M.USD.EUR.SP00.A" },                      // dollar pr. euro
};
const ECB_IDS = Object.keys(ECB_SPECS) as EcbId[];
export const FRED_IDS: FredId[] = ["fedRate", "usCpi", "us10y", "sp500", "omxDk", "fedBal"];
export const MACRO_IDS: MacroId[] = [...DST_IDS, ...ECB_IDS, ...FRED_IDS];

const PointSchema = z.object({ p: z.string().regex(/^\d{4}(M\d{2}|K[1-4])$/), v: z.number().finite() });
export type MacroPoint = z.infer<typeof PointSchema>;
const DataSchema = z.object({ fetchedAt: z.string(), series: z.record(z.string(), z.array(PointSchema)), failed: z.array(z.string()) });
export interface MacroData { fetchedAt: string; series: Partial<Record<MacroId, MacroPoint[]>>; failed: MacroId[] }

const KEY = "bb-macro-v1", TTL = 6 * 3600e3;

/** Statistikbankens BULK-format: "…;TID;INDHOLD" med semikolon og komma som decimaltegn. ".." = mangler. */
export function parseBulk(text: string): MacroPoint[] {
  const out: MacroPoint[] = [];
  for (const line of text.trim().split(/\r?\n/).slice(1)) {
    const cells = line.split(";"), p = cells[cells.length - 2], raw = cells[cells.length - 1];
    if (!p || !raw || raw.trim() === ".." || raw.trim() === "") continue;
    const r = PointSchema.safeParse({ p: p.trim(), v: Number(raw.trim().replace(/\./g, "").replace(",", ".")) });
    if (r.success) out.push(r.data);
  }
  return out.sort((a, b) => a.p.localeCompare(b.p));   // statistikbanken leverer ikke altid i tidsorden
}

export const macroUrl = (s: Spec) => {
  const qs = new URLSearchParams({ lang: "da", ...s.q, Tid: `(-n+${s.n})` });
  return `https://api.statbank.dk/v1/data/${s.table}/BULK?${qs}`;
};

const toPeriod = (d: Date) => `${d.getUTCFullYear()}M${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
export const ecbUrl = (id: EcbId, now: Date) => {
  const start = ECB_SPECS[id].steps ? "2015-01" : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 61, 1)).toISOString().slice(0, 7);
  return `https://data-api.ecb.europa.eu/service/data/${ECB_SPECS[id].key}?${new URLSearchParams({ format: "csvdata", detail: "dataonly", startPeriod: start })}`;
};

/** ECB's CSV: kolonnerne TIME_PERIOD ("2026-11" eller "2026-06-17") og OBS_VALUE. */
export function parseEcbCsv(text: string): { date: string; v: number }[] {
  const [head, ...rows] = text.trim().split(/\r?\n/);
  const cols = (head ?? "").split(","), ti = cols.indexOf("TIME_PERIOD"), vi = cols.indexOf("OBS_VALUE");
  if (ti < 0 || vi < 0) return [];
  return rows.flatMap((r) => {
    const c = r.split(","), date = c[ti]?.trim() ?? "", v = Number(c[vi]);
    return /^\d{4}-\d{2}(-\d{2})?$/.test(date) && c[vi]?.trim() && Number.isFinite(v) ? [{ date, v }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date));
}
/** Månedstal: "2026-11" → "2026M11". */
export const ecbMonthly = (rows: { date: string; v: number }[]): MacroPoint[] =>
  rows.filter((r) => r.date.length === 7).map((r) => ({ p: r.date.replace("-", "M"), v: r.v }));
/** Rentebeslutninger → renten ved udgangen af hver måned de seneste `n` måneder (til og med `now`). */
export function stepsToMonthly(changes: { date: string; v: number }[], now: Date, n = 61): MacroPoint[] {
  const out: MacroPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i + 1, 0)).toISOString().slice(0, 10);
    let v: number | undefined;
    for (const c of changes) if (c.date <= end) v = c.v;
    if (v != null) out.push({ p: toPeriod(new Date(end)), v });
  }
  return out;
}
const RemoteSchema = z.object({ series: z.record(z.string(), z.array(PointSchema)) });

/** Boligpriser for ét område og én boligtype: gennemsnitspris (kr., fri handel), stigning år/år og kvadratmeterpris (kr. pr. m²). */
export interface HouseData { fetchedAt: string; avg: MacroPoint[]; yoy: MacroPoint[]; m2: MacroPoint[] }
const HouseSchema = z.object({ fetchedAt: z.string(), avg: z.array(PointSchema), yoy: z.array(PointSchema), m2: z.array(PointSchema).default([]) });
const HOUSE_KEY = "bb-house-v2", HOUSE_TTL = 24 * 3600e3;
const M2Schema = z.object({ series: z.record(z.string(), z.array(PointSchema)) });
export const houseUrls = (area: string, type: string) => ({
  avg: macroUrl({ table: "EJEN77", q: { "OMRÅDE": area, EJENDOMSKATE: type, "BNØGLE": "3", OVERDRAG: "1" }, n: Q }),
  yoy: macroUrl({ table: "EJ56", q: { "OMRÅDE": area, EJENDOMSKATE: type, TAL: "310" }, n: Q }),
});
/** Stigning i procent mod samme kvartal året før (til kommuner, hvor kun kvadratmeterprisen findes). */
export function quarterYoy(pts: MacroPoint[]): MacroPoint[] {
  const by = new Map(pts.map((x) => [x.p, x.v]));
  return pts.flatMap((x) => { const b = by.get(`${+x.p.slice(0, 4) - 1}${x.p.slice(4)}`); return b ? [{ p: x.p, v: Math.round((x.v / b - 1) * 1000) / 10 }] : []; });
}
export type M2Remote = (areas: string[], types: string[]) => Promise<unknown>;

export function createMacroRepository(fetchFn: typeof fetch = (...a) => fetch(...a), storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage, now = () => Date.now(), remote?: () => Promise<unknown>, m2Remote?: M2Remote) {
  const cached = (): MacroData | null => {
    try { const r = DataSchema.safeParse(JSON.parse(storage?.getItem(KEY) ?? "null")); return r.success ? (r.data as MacroData) : null; } catch { return null; }
  };
  return {
    cached,
    /** Gemte tal, hvis de er under 6 timer gamle – ellers hentes de igen (tabeller, der fejler, beholder de gamle tal). */
    async load(force = false): Promise<MacroData> {
      const old = cached();
      if (!force && old && now() - Date.parse(old.fetchedAt) < TTL) return old;
      const get = async (url: string) => { const res = await fetchFn(url); if (!res.ok) throw new Error(String(res.status)); return res.text(); };
      const nonEmpty = (pts: MacroPoint[]) => { if (!pts.length) throw new Error("tom"); return pts; };
      const at = new Date(now());
      const dst = DST_IDS.map(async (id) => [id, nonEmpty(parseBulk(await get(macroUrl(MACRO_SPECS[id]))))] as const);
      const ecb = ECB_IDS.map(async (id) => {
        const rows = parseEcbCsv(await get(ecbUrl(id, at)));
        return [id, nonEmpty(ECB_SPECS[id].steps ? stepsToMonthly(rows, at) : ecbMonthly(rows))] as const;
      });
      const fred = (async () => {
        if (!remote) throw new Error("ingen server");
        const r = RemoteSchema.parse(await remote());
        return FRED_IDS.map((id) => [id, r.series[id]?.length ? r.series[id]! : null] as const);
      })().catch(() => FRED_IDS.map((id) => [id, null] as const));
      const settled = await Promise.all([...dst, ...ecb].map((p, i) => p.catch(() => [[...DST_IDS, ...ECB_IDS][i]!, null] as const)));
      const results: (readonly [MacroId, MacroPoint[] | null])[] = [...settled, ...(await fred)];
      const failed = results.filter(([, p]) => !p).map(([id]) => id);
      if (failed.length === MACRO_IDS.length) {
        if (old) return old;
        throw new Error("Kunne ikke hente samfundstallene. Tjek forbindelsen og prøv igen.");
      }
      const series: MacroData["series"] = {};
      for (const [id, p] of results) { const v = p ?? old?.series[id]; if (v) series[id] = v; }
      const data: MacroData = { fetchedAt: new Date(now()).toISOString(), series, failed };
      try { storage?.setItem(KEY, JSON.stringify(data)); } catch { /* fuld lagerplads – tallene vises stadig */ }
      return data;
    },
    /** Boligpriser for et område og en boligtype (gemmes 24 t pr. valg; offline = gemte tal). */
    async house(area: string, type: string, force = false): Promise<HouseData> {
      const k = `${area}|${type}`;
      let all: Record<string, unknown> = {};
      try { all = JSON.parse(storage?.getItem(HOUSE_KEY) ?? "{}") ?? {}; } catch { /* tom */ }
      const old = HouseSchema.safeParse(all[k]);
      if (!force && old.success && now() - Date.parse(old.data.fetchedAt) < HOUSE_TTL) return old.data;
      try {
        const kommune = isKommune(area), get = async (url: string) => { const res = await fetchFn(url); if (!res.ok) throw new Error(String(res.status)); return parseBulk(await res.text()); };
        const m2 = (async () => {
          if (!m2Remote || !(type in FD_TYPE)) return [];
          const fa = fdArea(area), ft = FD_TYPE[type as HouseType];
          return M2Schema.parse(await m2Remote([fa], [ft])).series[`${fa}|${ft}`] ?? [];
        })().catch(() => [] as MacroPoint[]);
        const u = houseUrls(area, type), none = Promise.resolve([] as MacroPoint[]);
        const [avg, yoy, sqm] = await Promise.all([kommune ? none : get(u.avg).catch(() => []), kommune ? none : get(u.yoy).catch(() => []), m2]);
        if (!avg.length && !yoy.length && !sqm.length) throw new Error("tom");
        const d: HouseData = { fetchedAt: new Date(now()).toISOString(), avg: avg.map((p) => ({ p: p.p, v: p.v * 1000 })), yoy: kommune ? quarterYoy(sqm) : yoy, m2: sqm };
        try { storage?.setItem(HOUSE_KEY, JSON.stringify({ ...all, [k]: d })); } catch { /* fuld */ }
        return d;
      } catch {
        if (old.success) return old.data;
        throw new Error("Boligpriserne kunne ikke hentes lige nu.");
      }
    },
  };
}
export type MacroRepository = ReturnType<typeof createMacroRepository>;
