import { describe, expect, it } from "vitest";
import { categoryGlyph, emojiPrefix, glyphForName } from "./category-glyph";

describe("Kategori-ikoner", () => {
  it("standardkategorierne får hver et passende ikon ud fra navnet", () => {
    const names: [string, string][] = [["Dagligvarer", "cart"], ["Restaurant & takeaway", "food"], ["Transport", "bus"], ["Bil & opladning", "car"], ["Bolig", "home"],
      ["Forsyning", "bolt"], ["Abonnementer", "loop"], ["Forsikring", "shld"], ["Shopping", "bag"], ["Personlig pleje & apotek", "care"], ["Fritid & oplevelser", "fun"],
      ["Rejser", "plane"], ["Gaver", "gift"], ["Andet", "dots"], ["Løn", "wage"], ["Anden indkomst", "plus"], ["Overførsel mellem egne konti", "swap"],
      ["Opsparing & investering", "piggy"], ["Store køb & investeringer", "gem"], ["Realkredit", "home"], ["Børn", "kid"], ["Fitness", "gym"]];
    for (const [n, id] of names) expect([n, glyphForName(n)]).toEqual([n, id]);
  });
  it("eget valg vinder, emoji bruges kun når navnet ikke siger noget", () => {
    expect(categoryGlyph({ name: "Dagligvarer", icon: "bb:gift" })).toEqual({ glyph: "gift" });
    expect(categoryGlyph({ name: "Dagligvarer", icon: "🍎" })).toEqual({ glyph: "cart" });
    expect(categoryGlyph({ name: "Zzz", icon: "🍎" })).toEqual({ emoji: "🍎" });
    expect(categoryGlyph({ name: "Zzz" })).toEqual({ glyph: "tag" });
    expect(emojiPrefix({ icon: "bb:cart" })).toBe("");
    expect(emojiPrefix({ icon: "🍎" })).toBe("🍎 ");
  });
});
