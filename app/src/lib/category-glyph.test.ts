import { describe, expect, it } from "vitest";
import { categoryGlyph, glyphForName } from "./category-glyph";

describe("Kategori-ikoner", () => {
  it("standardkategorierne får hver et passende ikon ud fra navnet", () => {
    const names: [string, string][] = [["Dagligvarer", "cart"], ["Restaurant & takeaway", "food"], ["Transport", "bus"], ["Bil & opladning", "car"], ["Bolig", "home"],
      ["Forsyning", "bolt"], ["Abonnementer", "loop"], ["Forsikring", "shld"], ["Shopping", "bag"], ["Personlig pleje & apotek", "care"], ["Fritid & oplevelser", "fun"],
      ["Rejser", "plane"], ["Gaver", "gift"], ["Andet", "dots"], ["Løn", "wage"], ["Anden indkomst", "plus"], ["Overførsel mellem egne konti", "swap"],
      ["Opsparing & investering", "piggy"], ["Store køb & investeringer", "gem"], ["Realkredit", "home"], ["Børn", "kid"], ["Fitness", "gym"], ["Gambling", "dice"], ["Spil & lotteri", "dice"], ["Ignoreret", "ban"], ["Større køb", "gem"], ["Store køb og investeringer", "gem"]];
    for (const [n, id] of names) expect([n, glyphForName(n)]).toEqual([n, id]);
  });
  it("eget valg vinder; gamle emojier oversættes til appens ikoner (aldrig emoji)", () => {
    expect(categoryGlyph({ name: "Dagligvarer", icon: "bb:gift" })).toEqual({ glyph: "gift" });
    expect(categoryGlyph({ name: "Dagligvarer", icon: "🍎" })).toEqual({ glyph: "cart" });
    expect(categoryGlyph({ name: "Zzz", icon: "🎰" })).toEqual({ glyph: "dice" });
    expect(categoryGlyph({ name: "Zzz", icon: "✈" })).toEqual({ glyph: "plane" });
    expect(categoryGlyph({ name: "Zzz", icon: "🍎" })).toEqual({ glyph: "tag" });
    expect(categoryGlyph({ name: "Zzz" })).toEqual({ glyph: "tag" });
  });
});
