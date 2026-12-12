/** Boligpriser pr. landsdel/region og boligtype (Danmarks Statistik EJEN77 + EJ56). Kommuner findes ikke i DST's åbne pristal. */
export const HOUSE_AREAS = [
  ["000", "Hele landet"], ["084", "Region Hovedstaden"], ["01", "Byen København"], ["02", "Københavns omegn"], ["03", "Nordsjælland"], ["04", "Bornholm"],
  ["085", "Region Sjælland"], ["05", "Østsjælland"], ["06", "Vest- og Sydsjælland"], ["083", "Region Syddanmark"], ["07", "Fyn"], ["08", "Sydjylland"],
  ["082", "Region Midtjylland"], ["09", "Østjylland"], ["10", "Vestjylland"], ["081", "Region Nordjylland"], ["11", "Nordjylland"],
] as const;
export const HOUSE_TYPES = [["0111", "Huse"], ["2103", "Ejerlejligheder"], ["0801", "Sommerhuse"]] as const;
export type HouseArea = (typeof HOUSE_AREAS)[number][0];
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

export const areaName = (a: string) => HOUSE_AREAS.find(([k]) => k === a)?.[1] ?? a;
export const typeName = (t: string) => HOUSE_TYPES.find(([k]) => k === t)?.[1] ?? t;
export const pickKey = (p: HousePick) => `${p.area}|${p.type}`;
export const pickName = (p: HousePick) => `${typeName(p.type)} · ${areaName(p.area)}`;
export const DEFAULT_PICKS: HousePick[] = [{ area: "01", type: "2103" }, { area: "000", type: "0111" }];
