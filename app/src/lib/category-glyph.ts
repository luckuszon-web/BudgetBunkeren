/**
 * Hvilket af appens egne ikoner (components/ui/glyphs.tsx) en kategori får:
 * selvvalgt ("bb:<id>" i `icon`) → ud fra navnet → kategoriens gamle emoji oversat → et neutralt mærke (aldrig emoji).
 */
export const GLYPH_IDS = ["cart", "food", "cup", "bus", "car", "bike", "home", "bolt", "loop", "phone", "shld", "bag", "care", "gym", "fun",
  "plane", "gift", "kid", "paw", "book", "sofa", "tool", "wage", "plus", "swap", "piggy", "gem", "fee", "tax", "card", "dots", "dice", "ban", "tag"] as const;
export type GlyphId = (typeof GLYPH_IDS)[number];

const translit = (s: string) => s.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa");

/** Rækkefølgen betyder noget: det første ord, der passer, vinder (fx "Bil & opladning" → bil, ikke el). */
const RULES: [RegExp, GlyphId][] = [
  [/dagligvare|supermarked|indkoeb|foedevare/, "cart"],
  [/gambl|casino|betting|\bbet\b|lotto|odds|poker|danske spil|\bspil ?(og|&) ?lotteri|lotteri|skrabelod/, "dice"],
  [/ignorer|udelad|taeller ikke|skjult/, "ban"],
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
  [/st(o|oe)r+e?s? ?koeb|investeringer$|engangs|stoerre/, "gem"],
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

/** Gamle emoji-valg oversat til appens ikoner (bruges kun, når navnet ikke siger noget). */
const EMOJI: Record<string, GlyphId> = {
  "🛒": "cart", "🍔": "food", "🍕": "food", "🍽️": "food", "☕": "cup", "🚌": "bus", "🚆": "bus", "🚗": "car", "⛽": "car", "🚲": "bike", "🏠": "home", "🏡": "home",
  "⚡": "bolt", "💡": "bolt", "🔁": "loop", "📺": "loop", "📱": "phone", "🛡️": "shld", "🛍️": "bag", "👕": "bag", "💊": "care", "💄": "care", "🏋️": "gym", "🎉": "fun", "🎬": "fun",
  "✈️": "plane", "🎁": "gift", "👶": "kid", "🐶": "paw", "🐱": "paw", "📚": "book", "🛋️": "sofa", "🔧": "tool", "💰": "wage", "💵": "plus", "🔄": "swap", "🐷": "piggy",
  "💎": "gem", "📈": "gem", "💸": "fee", "🏛️": "tax", "💳": "card", "🎲": "dice", "🎰": "dice", "🃏": "dice", "🚫": "ban", "🙈": "ban", "📦": "dots",
};

const bare = (e: string) => e.trim().replace(/\uFE0F/g, "");
const EMOJI_N = new Map(Object.entries(EMOJI).map(([k, v]) => [bare(k), v]));

/** Ikonet for en kategori – altid et af appens egne ikoner. */
export function categoryGlyph(c: { name?: string; icon?: string | null }): { glyph: GlyphId } {
  const own = c.icon?.startsWith("bb:") ? (c.icon.slice(3) as GlyphId) : null;
  if (own && (GLYPH_IDS as readonly string[]).includes(own)) return { glyph: own };
  const byName = c.name ? glyphForName(c.name) : null;
  if (byName) return { glyph: byName };
  const fromEmoji = c.icon ? EMOJI_N.get(bare(c.icon)) : undefined;
  return { glyph: fromEmoji ?? "tag" };
}

/** Navne til ikonvælgeren (skærmlæsere). */
export const GLYPH_LABEL: Record<GlyphId, string> = {
  cart: "Indkøbsvogn", food: "Kniv og gaffel", cup: "Kop", bus: "Bus", car: "Bil", bike: "Cykel", home: "Hus", bolt: "Lyn", loop: "Abonnement",
  phone: "Telefon", shld: "Skjold", bag: "Pose", care: "Pille", gym: "Håndvægt", fun: "Billet", plane: "Papirfly", gift: "Gave", kid: "Barn",
  paw: "Pote", book: "Bog", sofa: "Sofa", tool: "Skruenøgle", wage: "Pung", plus: "Plus", swap: "Pile", piggy: "Sparegris", gem: "Diamant",
  fee: "Procent", tax: "Offentlig bygning", card: "Kort", dots: "Prikker", dice: "Terning", ban: "Forbudt", tag: "Mærke",
};
