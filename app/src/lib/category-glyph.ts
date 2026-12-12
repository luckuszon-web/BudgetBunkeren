/**
 * Hvilket af appens egne ikoner (components/ui/glyphs.tsx) en kategori får:
 * selvvalgt ("bb:<id>" i `icon`) → ud fra navnet → kategoriens emoji → et neutralt mærke.
 */
export const GLYPH_IDS = ["cart", "food", "cup", "bus", "car", "bike", "home", "bolt", "loop", "phone", "shld", "bag", "care", "gym", "fun",
  "plane", "gift", "kid", "paw", "book", "sofa", "tool", "wage", "plus", "swap", "piggy", "gem", "fee", "tax", "card", "dots", "tag"] as const;
export type GlyphId = (typeof GLYPH_IDS)[number];

const translit = (s: string) => s.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa");

/** Rækkefølgen betyder noget: det første ord, der passer, vinder (fx "Bil & opladning" → bil, ikke el). */
const RULES: [RegExp, GlyphId][] = [
  [/dagligvare|supermarked|indkoeb|foedevare/, "cart"],
  [/restaurant|takeaway|take away|spise ?ude|cafe|kantine|frokost|fastfood/, "food"],
  [/kaffe|bager/, "cup"],
  [/\bbil|benzin|braendstof|parkering|opladning|vaerksted/, "car"],
  [/cykel/, "bike"],
  [/transport|offentlig|rejsekort|\btog\b|\bbus\b|taxa|pendl/, "bus"],
  [/rejse|ferie|fly\b|hotel/, "plane"],
  [/husleje|\bleje\b|bolig|realkredit|ejendom|\bhus\b|lejlighed|andel/, "home"],
  [/forsyning|\bel\b|strom|vand|varme|energi|gas\b/, "bolt"],
  [/mobil|telefon|internet|bredbaand/, "phone"],
  [/abonnement|streaming|medlemskab|licens/, "loop"],
  [/forsikring/, "shld"],
  [/fagforening|a-kasse|akasse|kontingent/, "card"],
  [/pleje|apotek|sundhed|laege|tandlaege|medicin|frisoer|skoenhed/, "care"],
  [/fitness|sport|traening|motion/, "gym"],
  [/boern|barn|institution|vuggestue|boernehave|\bsfo\b|lommepenge/, "kid"],
  [/kaeledyr|\bhund|\bkat\b|dyrlaege/, "paw"],
  [/uddannelse|skole|kursus|boeger|\bbog/, "book"],
  [/moebler|indretning|hjem\b|bolig ?indretning/, "sofa"],
  [/vedligehold|haandvaerker|reparation|have\b|byggemarked/, "tool"],
  [/shopping|toej|sko\b|elektronik|toej/, "bag"],
  [/fritid|oplevelse|underholdning|hobby|biograf|koncert|spil/, "fun"],
  [/gave|julegave|foedselsdag/, "gift"],
  [/store koeb|investeringer$|engangs/, "gem"],
  [/opsparing|investering|pension|aktie/, "piggy"],
  [/overfoersel|egne konti|mellem konti/, "swap"],
  [/\bloen\b|^loen|lon\b|salary/, "wage"],
  [/indkomst|indtaegt|refusion|tilskud|boernepenge|su\b/, "plus"],
  [/gebyr|renter?\b|\blaan|gaeld|afdrag|kredit/, "fee"],
  [/\bskat|restskat/, "tax"],
  [/andet|diverse|oevrig|ukendt/, "dots"],
];

export function glyphForName(name: string): GlyphId | null {
  const n = translit(name);
  for (const [re, id] of RULES) if (re.test(n)) return id;
  return null;
}

/** Ikonet for en kategori: et af appens ikoner – eller en emoji, hvis navnet ikke siger noget og der er valgt én. */
export function categoryGlyph(c: { name?: string; icon?: string | null }): { glyph: GlyphId } | { emoji: string } {
  const own = c.icon?.startsWith("bb:") ? (c.icon.slice(3) as GlyphId) : null;
  if (own && (GLYPH_IDS as readonly string[]).includes(own)) return { glyph: own };
  const byName = c.name ? glyphForName(c.name) : null;
  if (byName) return { glyph: byName };
  if (c.icon && !c.icon.startsWith("bb:")) return { emoji: c.icon };
  return { glyph: "tag" };
}

/** Emoji til tekst-steder, hvor der ikke kan stå et ikon (fx <option>). */
export const emojiPrefix = (c: { icon?: string | null }) => (c.icon && !c.icon.startsWith("bb:") ? `${c.icon} ` : "");

/** Navne til ikonvælgeren (skærmlæsere). */
export const GLYPH_LABEL: Record<GlyphId, string> = {
  cart: "Indkøbsvogn", food: "Kniv og gaffel", cup: "Kop", bus: "Bus", car: "Bil", bike: "Cykel", home: "Hus", bolt: "Lyn", loop: "Abonnement",
  phone: "Telefon", shld: "Skjold", bag: "Pose", care: "Pille", gym: "Håndvægt", fun: "Billet", plane: "Papirfly", gift: "Gave", kid: "Barn",
  paw: "Pote", book: "Bog", sofa: "Sofa", tool: "Skruenøgle", wage: "Pung", plus: "Plus", swap: "Pile", piggy: "Sparegris", gem: "Diamant",
  fee: "Procent", tax: "Offentlig bygning", card: "Kort", dots: "Prikker", tag: "Mærke",
};
