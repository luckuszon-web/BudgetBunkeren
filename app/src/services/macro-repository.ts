/**
 * Samfundsøkonomiske nøgletal fra Danmarks Statistik (api.statbank.dk – åbent, gratis, uden nøgle; også Nationalbankens tal).
 * Hentes direkte fra browseren og gemmes på enheden, så siden virker offline. Ingen personlige data sendes med.
 */
import { z } from "zod";

export type MacroId = "policy" | "cpi" | "food" | "eur" | "m1" | "m3" | "lending" | "base" | "mortVar" | "mortFix"
  | "bankLend" | "bankDep" | "houseKbh" | "houseDk" | "confidence" | "unemp" | "gdp" | "wage" | "forced" | "bankrupt";

interface Spec { table: string; q: Record<string, string>; n: number }
const M = 61, Q = 21;   // 5 år + 1 periode tilbage (måned/kvartal)

/** Præcis hvilke tal der hentes (tabel + værdier). Se tabellerne på statistikbanken.dk. */
export const MACRO_SPECS: Record<MacroId, Spec> = {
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
export const MACRO_IDS = Object.keys(MACRO_SPECS) as MacroId[];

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

export function createMacroRepository(fetchFn: typeof fetch = (...a) => fetch(...a), storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage === "undefined" ? null : localStorage, now = () => Date.now()) {
  const cached = (): MacroData | null => {
    try { const r = DataSchema.safeParse(JSON.parse(storage?.getItem(KEY) ?? "null")); return r.success ? (r.data as MacroData) : null; } catch { return null; }
  };
  return {
    cached,
    /** Gemte tal, hvis de er under 6 timer gamle – ellers hentes de igen (tabeller, der fejler, beholder de gamle tal). */
    async load(force = false): Promise<MacroData> {
      const old = cached();
      if (!force && old && now() - Date.parse(old.fetchedAt) < TTL) return old;
      const results = await Promise.all(MACRO_IDS.map(async (id) => {
        try {
          const res = await fetchFn(macroUrl(MACRO_SPECS[id]));
          if (!res.ok) throw new Error(String(res.status));
          const pts = parseBulk(await res.text());
          if (!pts.length) throw new Error("tom");
          return [id, pts] as const;
        } catch { return [id, null] as const; }
      }));
      const failed = results.filter(([, p]) => !p).map(([id]) => id);
      if (failed.length === MACRO_IDS.length) {
        if (old) return old;
        throw new Error("Kunne ikke hente tal fra Danmarks Statistik. Tjek forbindelsen og prøv igen.");
      }
      const series: MacroData["series"] = {};
      for (const [id, p] of results) { const v = p ?? old?.series[id]; if (v) series[id] = v; }
      const data: MacroData = { fetchedAt: new Date(now()).toISOString(), series, failed };
      try { storage?.setItem(KEY, JSON.stringify(data)); } catch { /* fuld lagerplads – tallene vises stadig */ }
      return data;
    },
  };
}
export type MacroRepository = ReturnType<typeof createMacroRepository>;
