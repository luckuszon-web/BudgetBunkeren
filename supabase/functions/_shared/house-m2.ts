// Kvadratmeterpriser fra Finans Danmarks boligmarkedsstatistik (tabel BM010, realiseret handelspris, kr. pr. m²).
// Rene funktioner – delt med appen og testet i app/src/__tests__/house-m2.test.ts. Kun områdekoder og boligtyper sendes.

export const FD_BASE = "https://rkr.statistikbank.dk/statbank5a";
export const FD_DEFINE = `${FD_BASE}/SelectVarVal/Define.asp?MainTable=BM010&PLanguage=0&PXSId=0`;
export const FD_SAVE = `${FD_BASE}/SelectVarVal/saveselections.asp`;
export const fdPxUrl = (query: string) => `${FD_BASE}/Temp/${query}.px`;

/** Boligtyper: "1" = parcel-/rækkehus, "2" = ejerlejlighed, "3" = fritidshus. */
export const FD_TYPES = ["1", "2", "3"] as const;
export type FdType = (typeof FD_TYPES)[number];
/** Gyldig områdekode: "00" = hele landet, regioner (081–085), landsdele (01–11), kommuner (3 cifre). */
export const validFdArea = (a: unknown): a is string => typeof a === "string" && /^\d{2,3}$/.test(a);

/** Kvartalerne (fx "2026K2"), som tabellen tilbyder lige nu – nyeste n, ældst først. */
export function parsePeriods(html: string, n = 40): string[] {
  const i = html.search(/NAME="var4"/i);
  if (i < 0) return [];
  const seg = html.slice(i, html.toLowerCase().indexOf("</select>", i));
  const all = [...seg.matchAll(/value="(\d{4}K[1-4])"/gi)].map((m) => m[1]!);
  return [...new Set(all)].sort().slice(-n);
}

/** Formularen, som Finans Danmarks statistikbank forventer (samme felter som deres egen side). */
export function m2FormBody(areas: string[], types: string[], periods: string[]): string {
  const p = new URLSearchParams({
    MainTable: "BM010", SubTable: "S0", PLanguage: "0", FF: "20", OldTab: "SELECT", SavePXSId: "0", TS: "ShowTable", tidrubr: "rubrik4",
    rubrik4: "kvartal", SelCont: "Indhold", Contents: "Indhold", SubjectCode: "201", antvar: "4", action: "urval", guest: "-1",
    GuestFileSize: "20000", MaxFileSize: "20000", V1: "OMR20", VS1: "VM20NYKOM010", V2: "EJKAT20", VS2: "VM20EJKAT010", V3: "PRIS20",
    VS3: "VM20PRIS010", V4: "Tid", VS4: "",
  });
  for (const a of areas) p.append("var1", a);
  for (const t of types) p.append("var2", t);
  p.append("var3", "REAL");
  for (const t of periods) p.append("var4", t);
  return p.toString();
}

/** Navnet på den midlertidige datafil i svaret på formularen. */
export const queryFile = (html: string) => html.match(/Queryfile=(\d+BM010)/)?.[1] ?? null;

type Point = { p: string; v: number };
/** Læser en PC-Axis-fil → serier pr. "område|boligtype". ".." og 0 = ingen handler i kvartalet (udelades). */
export function parsePx(text: string): Record<string, Point[]> {
  const kw: Record<string, string> = {};
  for (const stmt of text.split(/;\s*(?:\r?\n|$)/)) {
    const m = stmt.match(/^\s*([A-Z-]+(?:\("[^"]*"\))?)\s*=\s*([\s\S]*)$/);
    if (m) kw[m[1]!] = m[2]!.trim();
  }
  const list = (s: string | undefined) => [...(s ?? "").matchAll(/"([^"]*)"/g)].map((m) => m[1]!);
  const dims = [...list(kw.STUB), ...list(kw.HEADING)];
  const codes = dims.map((d) => list(kw[`CODES("${d}")`]));
  if (!dims.length || codes.some((c) => !c.length) || kw.DATA == null) return {};
  const cells = kw.DATA.split(/\s+/).filter(Boolean);
  const ai = dims.findIndex((d) => d === "område"), ti = dims.findIndex((d) => d === "ejendomskategori"), pi = dims.findIndex((d) => d === "tid");
  if (ai < 0 || ti < 0 || pi < 0) return {};
  const out: Record<string, Point[]> = {};
  cells.forEach((raw, idx) => {
    const v = Number(raw.replace(/"/g, ""));
    if (!Number.isFinite(v) || v <= 0) return;
    let rest = idx;
    const at: number[] = new Array(dims.length);
    for (let d = dims.length - 1; d >= 0; d--) { at[d] = rest % codes[d]!.length; rest = Math.floor(rest / codes[d]!.length); }
    const key = `${codes[ai]![at[ai]!]}|${codes[ti]![at[ti]!]}`;
    (out[key] ??= []).push({ p: codes[pi]![at[pi]!]!, v });
  });
  for (const k of Object.keys(out)) out[k]!.sort((a, b) => a.p.localeCompare(b.p));
  return out;
}

/** Henter kvadratmeterpriser for op til 12 områder og alle valgte boligtyper (serverside – siden tillader ikke kald fra browseren). */
export async function fetchM2(areas: string[], types: string[], fetchFn: typeof fetch = fetch): Promise<Record<string, Point[]>> {
  const dec = new TextDecoder("windows-1252");
  const text = async (r: Response) => { if (!r.ok) throw new Error(String(r.status)); return dec.decode(await r.arrayBuffer()); };
  const t = (ms: number) => ({ signal: AbortSignal.timeout(ms) });
  const periods = parsePeriods(await text(await fetchFn(FD_DEFINE, t(15000))));
  if (!periods.length) throw new Error("ingen perioder");
  for (let attempt = 0; attempt < 2; attempt++) {
    const html = await text(await fetchFn(FD_SAVE, { ...t(20000), method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: m2FormBody(areas, types, periods) }));
    const q = queryFile(html);
    if (!q) continue;
    const data = parsePx(await text(await fetchFn(fdPxUrl(q), t(15000))));
    if (Object.keys(data).length) return data;
  }
  throw new Error("ingen data");
}
