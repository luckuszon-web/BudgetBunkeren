import { describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT, moveCard, normalizeLayout } from "./dashboard-layout";

describe("opsætning af Overblik", () => {
  it("bruger standard ved tom eller ødelagt opsætning", () => {
    expect(normalizeLayout(null)).toEqual(DEFAULT_LAYOUT);
    expect(normalizeLayout({ order: "x", hidden: 3 })).toEqual(DEFAULT_LAYOUT);
  });
  it("beholder egen rækkefølge, fjerner ukendte og indsætter nye kort på standardpladsen", () => {
    const l = normalizeLayout({ order: ["donut", "hero", "gammel", "donut"], hidden: ["pace", "gammel"] });
    expect(l.order.slice(0, 4)).toEqual(["donut", "heatmap", "hero", "score"]);   // heatmap følger donut
    expect(l.order).toHaveLength(DEFAULT_LAYOUT.order.length);
    expect(l.hidden).toEqual(["pace"]);
    expect(normalizeLayout({ sizes: { hero: 3, score: 7, gammel: 2 } }).sizes).toEqual({ hero: 3 });
  });
  it("flytter et kort", () => {
    expect(moveCard(["hero", "score", "figures"], "figures", 0)).toEqual(["figures", "hero", "score"]);
    expect(moveCard(["hero", "score", "figures"], "hero", 9)).toEqual(["score", "figures", "hero"]);
  });
});
