// Små, afgrænsede AI-opgaver ud over samtalen: forklar samfundstallene og lav pænere butiksnavne.
// Ingen af dem får brugerens økonomi – kun offentlige tal eller butikstekster.

export const MACRO_SYSTEM = `Du er en dansk økonom, der forklarer samfundsøkonomien for en almindelig dansker i en budget-app.
Du får de nyeste offentlige tal (Danmarks Statistik, Nationalbanken, ECB, FRED) og appens egen regelbaserede vurdering.
Skriv 4-6 korte sætninger på dansk om de vigtigste SAMMENHÆNGE lige nu: hvorfor renten er, som den er (ECB, fastkurspolitik, inflation),
hvad det betyder for lån, opsparing og boligmarkedet, og hvad man skal holde øje med de næste måneder.
- Brug kun tallene i data, og nævn de konkrete tal. Opfind ikke tal, prognoser eller nyheder.
- Ingen overskrifter og ingen punktlister. **Fed** højst 2 gange.
- Ingen investeringsråd og ingen garantier – beskriv forventninger som "markedet regner med" eller "det tyder på".`;

export const NAMES_SYSTEM = `Du rydder op i butiksnavne fra danske kontoudtog.
For hver linje får du en nøgle, nogle rå tekster fra banken og appens nuværende bud på et navn.
Giv det navn, en dansker ville kalde butikken eller firmaet: kort (1-3 ord), korrekt stavet med normal brug af store og små bogstaver,
uden kortnumre, byer, betalingsformidlere (Nets, PayPal, SumUp, Zettle), valuta, datoer eller selskabsform, medmindre den er en del af navnet.
Eksempler: "DK NETS*WOLT 4471" → "Wolt", "NETTO 1234 KBH V" → "Netto", "SPOTIFY P1A2B3" → "Spotify", "7-ELEVEN 2134" → "7-Eleven".
Hvis du ikke kan se, hvad det er, så gentag det nuværende bud. Svar KUN med JSON: {"names":[{"key":"...","name":"..."}]} med én række pr. nøgle.`;

/** JSON fra modellens svar – også hvis det står i en kodeblok. */
export function parseNames(text: string, keys: Set<string>): Record<string, string> {
  const m = /\{[\s\S]*\}/.exec(text);
  if (!m) return {};
  try {
    const rows = (JSON.parse(m[0]) as { names?: { key?: unknown; name?: unknown }[] }).names ?? [];
    const out: Record<string, string> = {};
    for (const r of rows) {
      if (typeof r.key !== "string" || typeof r.name !== "string" || !keys.has(r.key)) continue;
      const name = r.name.trim().slice(0, 60);
      if (name) out[r.key] = name;
    }
    return out;
  } catch { return {}; }
}

/** Kvitteringsscanning: varegrupper (samme liste som appens features/receipt-scan.ts). */
export const RECEIPT_GROUPS = [
  "Frugt og grønt", "Kød og fisk", "Mejeri og æg", "Brød og bager", "Kolonial", "Frost", "Færdigmad", "Slik og snacks",
  "Drikkevarer", "Alkohol", "Tobak", "Husholdning", "Personlig pleje", "Apotek og sundhed", "Baby og børn", "Kæledyr",
  "Tøj og sko", "Elektronik", "Bolig og have", "Fritid og hobby", "Restaurant og café", "Transport", "Pant", "Rabat", "Andet",
];

export const RECEIPT_SYSTEM = `Du læser et foto af en kvittering for en dansk budget-app.
Find butikkens navn, købsdatoen (YYYY-MM-DD, tom hvis den ikke kan læses), totalbeløbet i kroner og hver varelinje.
- Varenavne skrives pænt og kort på dansk (fx "Letmælk 1 l", ikke "LETMÆLK 1L 0,5%").
- Beløb er det betalte beløb for linjen (antal × stykpris) som positivt tal. Rabatter trækkes fra den vare, de hører til. Kan det ikke lade sig gøre, så lav en linje med gruppen "Rabat" og negativt beløb.
- Pant er sin egen linje med gruppen "Pant".
- Vælg den gruppe, der passer bedst til hver vare.
- category_id: vælg den af brugerens kategorier, varen passer bedst under (fx sæbe under en husholdnings-kategori, hvis den findes, ellers samme kategori som resten af indkøbet). Brug "" kun hvis ingen passer.
- Er billedet ikke en kvittering eller ulæseligt, så returnér tomme felter og ingen varer.`;

/** JSON-skema til struktureret svar. Kategorierne er brugerens egne id'er (eller ""). */
export function receiptSchema(categoryIds: string[]) {
  return {
    type: "object", additionalProperties: false, required: ["store", "date", "total", "items"],
    properties: {
      store: { type: "string" }, date: { type: "string" }, total: { type: "number" },
      items: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "amount", "group", "category_id"], properties: {
        name: { type: "string" }, amount: { type: "number" }, group: { type: "string", enum: RECEIPT_GROUPS }, category_id: { type: "string", enum: [...categoryIds, ""] },
      } } },
    },
  };
}
