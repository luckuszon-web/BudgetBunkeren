/**
 * Boligpriser pr. område og boligtype. Landsdele/regioner: gennemsnitspris + stigning fra Danmarks Statistik (EJEN77 + EJ56)
 * og kvadratmeterpris fra Finans Danmark (BM010). Kommuner: kun Finans Danmark (DST har ikke kommuner).
 */
export const HOUSE_AREAS = [
  ["000", "Hele landet"], ["084", "Region Hovedstaden"], ["01", "Byen København"], ["02", "Københavns omegn"], ["03", "Nordsjælland"], ["04", "Bornholm"],
  ["085", "Region Sjælland"], ["05", "Østsjælland"], ["06", "Vest- og Sydsjælland"], ["083", "Region Syddanmark"], ["07", "Fyn"], ["08", "Sydjylland"],
  ["082", "Region Midtjylland"], ["09", "Østjylland"], ["10", "Vestjylland"], ["081", "Region Nordjylland"], ["11", "Nordjylland"],
] as const;
export const HOUSE_TYPES = [["0111", "Huse"], ["2103", "Ejerlejligheder"], ["0801", "Sommerhuse"]] as const;
/** De 98 kommuner (kode, navn, landsdel) – fra Finans Danmarks boligmarkedsstatistik. */
export const KOMMUNER: readonly (readonly [string, string, string])[] = [
  ["165", "Albertslund", "02"], ["201", "Allerød", "03"], ["420", "Assens", "07"], ["151", "Ballerup", "02"], ["530", "Billund", "08"],
  ["400", "Bornholm", "04"], ["153", "Brøndby", "02"], ["810", "Brønderslev", "11"], ["155", "Dragør", "01"], ["240", "Egedal", "03"],
  ["561", "Esbjerg", "08"], ["430", "Faaborg-Midtfyn", "07"], ["563", "Fanø", "08"], ["710", "Favrskov", "09"], ["320", "Faxe", "06"],
  ["210", "Fredensborg", "03"], ["607", "Fredericia", "08"], ["147", "Frederiksberg", "01"], ["813", "Frederikshavn", "11"],
  ["250", "Frederikssund", "03"], ["190", "Furesø", "03"], ["157", "Gentofte", "02"], ["159", "Gladsaxe", "02"], ["161", "Glostrup", "02"],
  ["253", "Greve", "05"], ["270", "Gribskov", "03"], ["376", "Guldborgsund", "06"], ["510", "Haderslev", "08"], ["260", "Halsnæs", "03"],
  ["766", "Hedensted", "09"], ["217", "Helsingør", "03"], ["163", "Herlev", "02"], ["657", "Herning", "10"], ["219", "Hillerød", "03"],
  ["860", "Hjørring", "11"], ["316", "Holbæk", "06"], ["661", "Holstebro", "10"], ["615", "Horsens", "09"], ["167", "Hvidovre", "02"],
  ["169", "Høje-Taastrup", "02"], ["223", "Hørsholm", "03"], ["756", "Ikast-Brande", "10"], ["183", "Ishøj", "02"], ["849", "Jammerbugt", "11"],
  ["326", "Kalundborg", "06"], ["440", "Kerteminde", "07"], ["621", "Kolding", "08"], ["101", "København", "01"], ["259", "Køge", "05"],
  ["482", "Langeland", "07"], ["350", "Lejre", "05"], ["665", "Lemvig", "10"], ["360", "Lolland", "06"], ["173", "Lyngby-Taarbæk", "02"],
  ["825", "Læsø", "11"], ["846", "Mariagerfjord", "11"], ["410", "Middelfart", "07"], ["773", "Morsø", "11"], ["707", "Norddjurs", "09"],
  ["480", "Nordfyns", "07"], ["450", "Nyborg", "07"], ["370", "Næstved", "06"], ["727", "Odder", "09"], ["461", "Odense", "07"],
  ["306", "Odsherred", "06"], ["730", "Randers", "09"], ["840", "Rebild", "11"], ["760", "Ringkøbing-Skjern", "10"], ["329", "Ringsted", "06"],
  ["265", "Roskilde", "05"], ["230", "Rudersdal", "03"], ["175", "Rødovre", "02"], ["741", "Samsø", "09"], ["740", "Silkeborg", "09"],
  ["746", "Skanderborg", "09"], ["779", "Skive", "10"], ["330", "Slagelse", "06"], ["269", "Solrød", "05"], ["340", "Sorø", "06"],
  ["336", "Stevns", "06"], ["671", "Struer", "10"], ["479", "Svendborg", "07"], ["706", "Syddjurs", "09"], ["540", "Sønderborg", "08"],
  ["787", "Thisted", "11"], ["185", "Tårnby", "01"], ["550", "Tønder", "08"], ["187", "Vallensbæk", "02"], ["573", "Varde", "08"],
  ["575", "Vejen", "08"], ["630", "Vejle", "08"], ["820", "Vesthimmerlands", "11"], ["791", "Viborg", "10"], ["390", "Vordingborg", "06"],
  ["580", "Aabenraa", "08"], ["851", "Aalborg", "11"], ["751", "Aarhus", "09"], ["492", "Ærø", "07"],
];
export type HouseArea = string;
export type HouseType = (typeof HOUSE_TYPES)[number][0];
export interface HousePick { area: HouseArea; type: HouseType }

/** Hvilke kommuner hører til hvilken landsdel (de største byer – til at finde sin egen landsdel). */
export const AREA_HINT: Partial<Record<HouseArea, string>> = {
  "01": "København, Frederiksberg, Dragør, Tårnby", "02": "Gentofte, Lyngby, Gladsaxe, Ballerup, Albertslund, Brøndby, Hvidovre m.fl.",
  "03": "Hillerød, Helsingør, Rudersdal, Furesø, Fredensborg, Halsnæs m.fl.", "05": "Roskilde, Køge, Greve, Solrød, Lejre, Stevns",
  "06": "Næstved, Slagelse, Holbæk, Kalundborg, Ringsted, Lolland m.fl.", "07": "Odense, Svendborg, Nyborg, Middelfart m.fl.",
  "08": "Esbjerg, Kolding, Vejle, Fredericia, Sønderborg, Aabenraa m.fl.", "09": "Aarhus, Randers, Horsens, Silkeborg, Skanderborg m.fl.",
  "10": "Herning, Holstebro, Viborg, Ikast-Brande, Ringkøbing-Skjern m.fl.", "11": "Aalborg, Hjørring, Frederikshavn, Thisted m.fl.",
};

export const isKommune = (a: string) => KOMMUNER.some(([k]) => k === a);
export const validArea = (a: string) => isKommune(a) || HOUSE_AREAS.some(([k]) => k === a);
export const areaName = (a: string) => HOUSE_AREAS.find(([k]) => k === a)?.[1] ?? KOMMUNER.find(([k]) => k === a)?.[1] ?? a;
/** Finans Danmarks koder: hele landet hedder "00"; boligtyper 1 = parcel-/rækkehus, 2 = ejerlejlighed, 3 = fritidshus. */
export const fdArea = (a: string) => (a === "000" ? "00" : a);
export const FD_TYPE: Record<HouseType, string> = { "0111": "1", "2103": "2", "0801": "3" };
export const typeName = (t: string) => HOUSE_TYPES.find(([k]) => k === t)?.[1] ?? t;
export const pickKey = (p: HousePick) => `${p.area}|${p.type}`;
export const pickName = (p: HousePick) => `${typeName(p.type)} · ${areaName(p.area)}`;
export const DEFAULT_PICKS: HousePick[] = [{ area: "01", type: "2103" }, { area: "000", type: "0111" }];
