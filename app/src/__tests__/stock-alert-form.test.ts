// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { buildRule, inFilter, isBuyAlert, kindOf, levelAlerts, setOp } from "@/features/stock-alert-form";
import { createLocalStockWatch } from "@/services/stock-watch-repository";
import { AlertSchema, WatchSchema } from "@/services/schemas-stock-watch";

const watch = WatchSchema.parse({ symbol: "NOVO-B.CO", currency: "DKK", buy_price: 300, target_price: 450, stop_loss: 260 });
const alert = (rule: unknown, extra = {}) => AlertSchema.parse({ id: 1, symbol: "NOVO-B.CO", rule, ...extra });

describe("Smart Watchlist – formular og filtre", () => {
  it("niveau-alarmer for købspris, mål og stop – uden dubletter", () => {
    const l = levelAlerts(watch, []);
    expect(l.map((a) => [a.title, a.rule.conds[0]!.op, a.rule.conds[0]!.value, a.priority])).toEqual([
      ["Købsniveau nået", "below", 300, "normal"], ["Kursmål nået", "above", 450, "normal"], ["Stop-loss ramt", "below", 260, "hoej"]]);
    expect(levelAlerts(watch, [alert({ conds: [{ ind: "price", op: "below", value: 300 }] })])).toHaveLength(2);
    expect(levelAlerts({ ...watch, buy_price: null, target_price: null, stop_loss: null }, [])).toEqual([]);
  });
  it("regel fra formularen: kursændring måles fra nu, ugyldige tal afvises, mellem får to tal", () => {
    expect(buildRule([{ ind: "change", op: "fallBy", value: 10 }], "all", 1, "daily", 412, 55)).toMatchObject({ base: 412 });
    expect(buildRule([{ ind: "score", op: "riseBy", value: 15 }], "all", 1, "weekly", 412, 55)).toMatchObject({ baseScore: 55, tf: "weekly" });
    expect(buildRule([{ ind: "price", op: "below" }], "all", 1, "daily", 412, 55)).toBeNull();
    expect(setOp({ ind: "price", op: "below", value: 300 }, "between", 412)).toEqual({ ind: "price", op: "between", value: 300, value2: 330 });
    expect(kindOf({ conds: [{ ind: "rsi", op: "below", value: 30 }, { ind: "macd", op: "bullishCross" }], mode: "all", tf: "daily" })).toBe("combined");
  });
  it("filtre: købsalarmer, positive/negative, udløst og status", () => {
    const buy = alert({ conds: [{ ind: "rsi", op: "crossUp", value: 30 }] }), fired = alert({ conds: [{ ind: "macd", op: "bearishCross" }] }, { last_fired_at: "2026-12-10T18:00:00Z" });
    expect(isBuyAlert(buy)).toBe(true);
    expect(isBuyAlert(fired)).toBe(false);
    expect(inFilter("koeb", watch, [buy], undefined, "2026-12-12")).toBe(true);
    expect(inFilter("udloest", watch, [fired], undefined, "2026-12-12")).toBe(true);
    expect(inFilter("udloest", watch, [fired], undefined, "2026-12-30")).toBe(false);
    expect(inFilter("positive", watch, [], { value: 72, kind: "teknisk" }, "2026-12-12")).toBe(true);
    const bad = { ...watch, signal: WatchSchema.shape.signal.parse({ news: [{ date: "2026-12-11", impact: "negativ", important: true, title: "x" }] }) };
    expect(inFilter("negative", bad, [], { value: 70, kind: "teknisk" }, "2026-12-12")).toBe(true);
    expect(inFilter("ejer", { ...watch, status: "ejer" }, [], undefined, "2026-12-12")).toBe(true);
  });
});

describe("lager på enheden", () => {
  beforeEach(() => localStorage.clear());
  it("gemmer aktier og alarmer, ret og slet – og fjernes en aktie, forsvinder dens alarmer", async () => {
    const r = createLocalStockWatch("t");
    await r.saveWatch({ symbol: "NOVO-B.CO", note: "Kig på regnskab" });
    const a = await r.saveAlert({ symbol: "NOVO-B.CO", title: "Køb", kind: "price", rule: { conds: [{ ind: "price", op: "below", value: 300 }], mode: "all", tf: "daily" }, repeat: false });
    await r.saveAlert({ ...a, active: false });
    let d = await r.load();
    expect(d).toMatchObject({ local: true, watch: [{ symbol: "NOVO-B.CO", note: "Kig på regnskab" }], alerts: [{ id: a.id, active: false }] });
    await r.removeWatch("NOVO-B.CO");
    d = await r.load();
    expect(d.watch).toEqual([]); expect(d.alerts).toEqual([]);
  });
  it("ugyldige regler i lageret springes over", () => {
    expect(AlertSchema.safeParse({ id: 1, symbol: "X", rule: { conds: [{ ind: "hack", op: "x" }] } }).success).toBe(false);
  });
});
