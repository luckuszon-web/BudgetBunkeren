/** "Kæden" fra Nationalbanken ud i økonomien – hvert led med grafer, forklaring og en status ud fra de nyeste tal. */
import { fmtUnit, lastPoint, yearChange, type Line } from "./macro";

export interface ChainStep { id: string; title: string; lead: string; charts: string[][]; status: (l: Record<string, Line>) => string }

const v = (l: Record<string, Line>, id: string) => lastPoint(l[id]?.points)?.v;
const f = (l: Record<string, Line>, id: string, signed = false) => { const x = v(l, id); return x == null ? "–" : fmtUnit(x, l[id]!.unit, signed); };
const ch = (l: Record<string, Line>, id: string) => {
  const c = yearChange(l[id]?.points);
  if (c == null) return "";
  if (Math.abs(c) < 0.05) return "uændret det seneste år";
  return `${c > 0 ? "op" : "ned"} ${fmtUnit(Math.abs(c), l[id]!.unit === "pct" ? "pp" : l[id]!.unit)} på et år`;
};

export const CHAIN: ChainStep[] = [
  {
    id: "cb", title: "1. Nationalbanken sætter renten",
    lead: "Danmark har fastkurspolitik: Nationalbanken holder kronen fast over for euroen og følger derfor Den Europæiske Centralbank (ECB). Hæves renten, bliver det dyrere at låne og mere attraktivt at spare – så falder efterspørgslen og dermed inflationen. Realrenten (rente minus inflation) viser, om penge reelt vokser.",
    charts: [["policy", "cpi"], ["realPolicy"], ["eur"]],
    status: (l) => {
      const r = v(l, "realPolicy");
      return `Renten er ${f(l, "policy")} (${ch(l, "policy")}). Med ${f(l, "cpi")} inflation er realrenten ${f(l, "realPolicy")}` +
        (r == null ? "." : r < 0 ? " – det er billigt at låne, og penge på kontoen mister værdi." : " – opsparing vokser reelt, og lån er reelt dyrere.");
    },
  },
  {
    id: "money", title: "2. Penge i systemet",
    lead: "Pengemængden M1 er kontanter og indestående på konti; M3 er den bredere opsparing. Når bankerne låner ud, skabes nye penge. Multiplikatoren viser, hvor mange kroner der cirkulerer for hver krone i Nationalbankens pengebase (sedler, mønter og bankernes indskud).",
    charts: [["m1g", "m3g", "lendg"], ["mult"]],
    status: (l) => {
      const g = v(l, "m1g"), pi = v(l, "cpi");
      return `M1 vokser ${f(l, "m1g")} om året, bankernes udlån ${f(l, "lendg")}. Multiplikatoren er ${f(l, "mult")}.` +
        (g != null && pi != null && g > pi + 3 ? " Pengemængden vokser markant hurtigere end priserne – et muligt tegn på kommende inflation." : "");
    },
  },
  {
    id: "rates", title: "3. Renten når ud til dig",
    lead: "Nationalbankens rente smitter af på bank- og boliglån. Variabel rente følger Nationalbanken tæt; fast rente følger de lange obligationsrenter og dermed markedets forventninger til fremtiden.",
    charts: [["mortFix", "mortVar"], ["bankLend", "bankDep"], ["realFix"]],
    status: (l) => {
      const fx = v(l, "mortFix"), vr = v(l, "mortVar");
      const spread = fx != null && vr != null ? fx - vr : null;
      return `Nye realkreditlån: fast ${f(l, "mortFix")}, variabelt ${f(l, "mortVar")}. Banken giver ${f(l, "bankDep")} på indlån og tager ${f(l, "bankLend")} for udlån.` +
        (spread == null ? "" : spread > 1 ? " Fast rente er klart over variabel – markedet regner med, at renten forbliver høj på lang sigt." : spread < 0 ? " Fast rente er under variabel – markedet forventer rentefald." : "");
    },
  },
  {
    id: "housing", title: "4. Bolig og kredit",
    lead: "Lavere renter gør det billigere at låne, så boligpriserne typisk stiger – og omvendt. Boligpriserne påvirker igen forbruget, fordi folk føler sig rigere (eller fattigere).",
    charts: [["houseKbh", "houseDk"]],
    status: (l) => `Lejligheder i København: ${f(l, "houseKbh", true)} på et år. Huse i hele landet: ${f(l, "houseDk", true)}.`,
  },
  {
    id: "demand", title: "5. Forbrug og stemning",
    lead: "Forbrugertilliden er et tidligt varsel: når danskerne er bekymrede, holder de igen med forbruget – før det kan ses i BNP. Over 0 = flere optimister end pessimister.",
    charts: [["confidence"], ["gdp"]],
    status: (l) => {
      const c = v(l, "confidence");
      return `Forbrugertilliden er ${f(l, "confidence")} (${c != null && c < 0 ? "flere pessimister end optimister" : "flere optimister"}). BNP voksede ${f(l, "gdp")} i seneste kvartal.`;
    },
  },
  {
    id: "result", title: "6. Resultatet: priser, job og løn",
    lead: "Pengepolitikkens mål er stabile priser (ca. 2 % inflation) og høj beskæftigelse. Stiger lønnen mere end priserne, bliver vi reelt rigere.",
    charts: [["cpi", "food"], ["unemp"], ["wage", "realWage"]],
    status: (l) => {
      const rw = v(l, "realWage");
      return `Inflationen er ${f(l, "cpi")} og ledigheden ${f(l, "unemp")}. Lønnen stiger ${f(l, "wage")} om året` +
        (rw == null ? "." : ` – reallønnen ${rw >= 0 ? "stiger" : "falder"} ${fmtUnit(Math.abs(rw), "pct")}.`);
    },
  },
  {
    id: "stress", title: "Stresstegn",
    lead: "Tvangsauktioner og konkurser er de første tegn på, at høje renter eller en svag økonomi begynder at gøre ondt hos husholdninger og virksomheder.",
    charts: [["forced"], ["bankrupt"]],
    status: (l) => `${f(l, "forced")} tvangsauktioner og ${f(l, "bankrupt")} konkurser i seneste måned (konkurser ${ch(l, "bankrupt")}).`,
  },
];

export const GLOSSARY: [string, string][] = [
  ["Styrerente", "Den rente, Nationalbanken giver bankerne for at have penge stående (indskudsbevisrenten). Alle andre renter tager udgangspunkt i den."],
  ["Inflation", "Hvor meget priserne er steget på et år. Målet er ca. 2 %."],
  ["Realrente", "Rente minus inflation. Negativ realrente = penge på kontoen mister købekraft, men lån bliver reelt billigere."],
  ["Fastkurspolitik", "Kronen holdes fast over for euroen (ca. 7,46 kr.). Derfor følger Nationalbanken ECB's renteændringer."],
  ["QE / QT", "Kvantitative lempelser (QE): centralbanken køber obligationer for at presse renten ned. Stramninger (QT): den sælger eller lader dem udløbe."],
  ["Pengemængde (M1, M3)", "M1 = kontanter + indestående på konti. M3 = også tidsindskud og lignende. Vokser den meget hurtigere end økonomien, kan det give inflation."],
  ["Pengebase", "Sedler, mønter og bankernes indskud i Nationalbanken – de penge, centralbanken selv styrer."],
  ["Pengemultiplikator", "Hvor mange kroner der er i omløb pr. krone i pengebasen. Bankernes udlån får den til at stige."],
  ["Obligationskurs og rente", "Når renten stiger, falder kursen på eksisterende obligationer – og omvendt. Derfor kan man indfri fastforrentede lån billigere, når renten stiger."],
  ["Forbrugertillid", "Spørgeskema om, hvordan danskerne ser på deres egen og landets økonomi. Et tidligt varsel om forbruget."],
];
