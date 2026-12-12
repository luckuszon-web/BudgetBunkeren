import { describe, expect, it } from "vitest";
import type { WatchItem } from "@/services/schemas-stock-watch";
import { markOf, markRank, markStep } from "../stock-marks";

const w = (status: WatchItem["status"], starred = false) => ({ symbol: "X", status, starred } as WatchItem);
describe("Ejet / Watchlist / Stjerne", () => {
  it("læser markeringerne", () => {
    expect(markOf(w("ejer", true))).toEqual({ owned: true, watch: false, star: true });
    expect(markOf(w("afventer"))).toEqual({ owned: false, watch: true, star: false });
    expect(markOf(w("stjerne"))).toEqual({ owned: false, watch: false, star: true });
    expect(markOf(null)).toEqual({ owned: false, watch: false, star: false });
  });
  it("slår til og fra – Ejet og Watchlist udelukker hinanden, stjernen bliver", () => {
    expect(markStep(null, "star", true, "X", { name: "X A/S" })).toEqual({ save: { symbol: "X", name: "X A/S", starred: true, status: "stjerne" } });
    expect(markStep(w("stjerne", true), "owned", true, "X")).toEqual({ save: { symbol: "X", status: "ejer", starred: true } });
    expect(markStep(w("interessant"), "owned", true, "X")).toEqual({ save: { symbol: "X", status: "ejer" } });
    expect(markStep(w("ejer", true), "owned", false, "X")).toEqual({ save: { symbol: "X", status: "stjerne", starred: true }, dropAlerts: false });
    expect(markStep(w("interessant", true), "watch", false, "X")).toEqual({ save: { symbol: "X", status: "stjerne", starred: true }, dropAlerts: true });
    expect(markStep(w("ejer"), "owned", false, "X")).toEqual({ remove: true });
    expect(markStep(w("stjerne", true), "star", false, "X")).toEqual({ remove: true });
    expect(markStep(w("ejer", true), "star", false, "X")).toEqual({ save: { symbol: "X", starred: false } });
    expect(markStep(w("ejer"), "owned", true, "X")).toBeNull();
  });
  it("stjerne først, så ejede, så watchlist", () => {
    expect([w("interessant"), w("ejer"), w("interessant", true)].map((x) => markRank(markOf(x)))).toEqual([4, 3, 1]);
  });
});
