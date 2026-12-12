/**
 * Forklaringer til nøgletallene øverst på Samfundsøkonomi (og boligpriserne): hvad tallet er, hvorfor det betyder noget,
 * hvad man skal være obs på ved ekstraordinært høje/lave værdier, og et "normalt" leje ud fra de seneste årtiers danske tal.
 * Rene data/funktioner – testes i macro-key-info.test.ts.
 */
import type { MacroPoint } from "@/services/macro-repository";

export interface KeyInfo { what: string; why: string; high: string; low: string; normal: [number, number]; normalText: string }

export const KEY_INFO: Record<string, KeyInfo> = {
  policy: {
    what: "Nationalbankens rente (folio/indlån) – den rente, bankerne får for at have penge stående i Nationalbanken. Den følger ECB, fordi kronen er bundet til euroen.",
    why: "Renten er økonomiens 'speeder og bremse'. Den smitter af på renten på dine lån, din opsparing og boligmarkedet – typisk inden for få måneder.",
    high: "Høj rente bremser økonomien: dyrere variable lån, faldende eller flade boligpriser og flere virksomheder i klemme. Til gengæld giver opsparing bedre rente. Tjek dine variable lån og din buffer.",
    low: "Lav eller negativ rente gør det billigt at låne og presser penge ud i aktier og boliger. Det kan skabe bobler, og penge på kontoen giver næsten ingenting. Pas på med at låne for meget, fordi det er billigt lige nu.",
    normal: [0.5, 3.5], normalText: "0,5–3,5 %",
  },
  cpi: {
    what: "Inflation: hvor meget priserne i supermarkedet, på husleje, el og meget andet er steget i forhold til samme måned sidste år.",
    why: "Inflation bestemmer, hvad dine penge er værd. Stiger lønnen mindre end priserne, falder din købekraft – også selvom du får flere kroner.",
    high: "Høj inflation æder opsparing og løn. Centralbankerne hæver typisk renten for at bremse den. Vær obs på, om din løn følger med, og om din opsparing giver mindst samme rente.",
    low: "Meget lav eller negativ inflation (deflation) lyder godt, men tyder på svag efterspørgsel. Folk udskyder køb, og virksomheder holder igen med ansættelser.",
    normal: [1, 3], normalText: "1–3 % (målet er ca. 2 %)",
  },
  realPolicy: {
    what: "Realrenten = renten minus inflationen. Den viser, om penge reelt vokser eller skrumper, når man har trukket prisstigningerne fra.",
    why: "Det er realrenten, der afgør, om det kan betale sig at spare op eller at låne. Den er et bedre mål for, hvor stram pengepolitikken er, end selve renten.",
    high: "Høj realrente: opsparing vokser reelt, men lån er reelt dyre, og økonomien bremses. Boligpriser og aktier kan komme under pres.",
    low: "Negativ realrente: penge på kontoen mister værdi hvert år, og det er reelt 'gratis' at låne. Det skubber folk mod aktier og boliger – og øger risikoen for bobler.",
    normal: [-1, 2], normalText: "−1 til 2 %",
  },
  mortFix: {
    what: "Den effektive rente på fastforrentede realkreditlån (typisk 30-årige obligationslån) – det, man betaler for et nyt boliglån med fast rente.",
    why: "Den afgør, hvor meget en bolig koster om måneden, og dermed hvor meget folk kan låne. Den hænger tæt sammen med de lange renter i Europa.",
    high: "Høj fast rente gør nye boliglån dyre og presser boligpriserne. Har du et gammelt lån med lav rente, kan kursen være faldet – så kan du måske nedbringe gælden ved at omlægge op.",
    low: "Lav fast rente gør det billigt at låne og fastlåse renten længe. Har du lån med højere rente, kan det betale sig at omlægge ned.",
    normal: [2, 5], normalText: "2–5 %",
  },
  houseKbh: {
    what: "Hvor meget priserne på ejerlejligheder i Byen København er steget eller faldet i forhold til samme kvartal året før.",
    why: "Boligen er de fleste danskeres største formue og gæld. Udviklingen påvirker friværdi, forbrug og hvor let det er at sælge.",
    high: "Store stigninger (over ca. 10 % om året) kan være tegn på overophedning – især hvis lønnen ikke følger med. Køb ikke i panik, og lån ikke til grænsen.",
    low: "Fald i priserne kan give negativ friværdi og gøre det svært at sælge eller omlægge. Faldene kommer ofte efter rentestigninger.",
    normal: [-2, 8], normalText: "−2 til 8 % om året",
  },
  unemp: {
    what: "Andelen af arbejdsstyrken, der er registreret ledig (bruttoledighed, sæsonkorrigeret).",
    why: "Ledigheden viser, hvor stærkt arbejdsmarkedet er – og dermed din jobsikkerhed og din forhandlingsstyrke ved lønforhandlinger.",
    high: "Stigende eller høj ledighed er et tegn på afmatning. Sørg for en buffer på 3–6 måneders udgifter og vær forsigtig med store nye lån.",
    low: "Meget lav ledighed betyder mangel på arbejdskraft: gode muligheder for jobskifte og lønstigninger, men det kan presse inflationen og dermed renterne op.",
    normal: [2.5, 5], normalText: "2,5–5 %",
  },
};

/** Boligpriser (egne nøgletal pr. område og boligtype): stigning på et år. */
export const HOUSE_INFO: KeyInfo = {
  what: "Gennemsnitlig salgspris i almindelig fri handel og prisudviklingen i forhold til samme kvartal året før (Danmarks Statistik).",
  why: "Prisudviklingen viser, om boligen er en god eller dårlig forretning lige nu i området, og påvirker friværdi og mulighed for at sælge.",
  high: "Store stigninger (over ca. 10 % om året) kan være tegn på overophedning, især hvis renten stiger samtidig. Lån ikke til grænsen.",
  low: "Fald kan give negativ friværdi og lang liggetid. Faldene kommer ofte et halvt til et helt år efter rentestigninger.",
  normal: [-2, 8], normalText: "−2 til 8 % om året",
};

export type Level = "high" | "low" | "normal";
export const levelOf = (info: KeyInfo, v: number | null | undefined): Level | null =>
  v == null ? null : v > info.normal[1] ? "high" : v < info.normal[0] ? "low" : "normal";
export const LEVEL_TEXT: Record<Level, string> = { high: "Ekstraordinært højt", low: "Ekstraordinært lavt", normal: "Inden for det normale" };

/** Laveste, højeste og gennemsnit i perioden. */
export function rangeStats(pts: readonly MacroPoint[]) {
  if (!pts.length) return null;
  const vs = pts.map((p) => p.v);
  return { min: Math.min(...vs), max: Math.max(...vs), avg: vs.reduce((a, b) => a + b, 0) / vs.length };
}
