import { describe, expect, it } from "vitest";
import { parseNames } from "../../../supabase/functions/advisor/tasks";
import type { Transaction } from "@/types/finance";
import { nameCandidates, nameChanges } from "./ai-names";

const t = (id: string, text: string, amount = -100, extra: Partial<Transaction> = {}) => ({ id, date: "2026-11-01", text, amount, account_id: "a", category_id: null, ...extra }) as Transaction;

describe("Pænere butiksnavne", () => {
  it("sender kun udgifter uden eget navn – aldrig overførsler mellem personer", () => {
    const items = nameCandidates([
      t("1", "DK NETS*WOLT 4471"), t("2", "DK NETS*WOLT 9921"), t("3", "NETTO 1234 KBH V"),
      t("4", "MobilePay Fra Anders And"), t("5", "Overførsel til opsparing"), t("6", "NETTO 1234 KBH V", 50), t("7", "Manuel", -10, { manual: true }),
    ], {});
    expect(items.map((i) => i.nu)).toEqual(["Dk Nets Wolt", "Netto 1234 Kbh"]);   // netop dem, AI kan gøre pænere
    expect(JSON.stringify(items)).not.toMatch(/Anders|Overførsel|Manuel/);
    expect(items[0]!.count).toBe(2);
    const own = { [items[0]!.key]: "Wolt" };
    expect(nameCandidates([t("1", "DK NETS*WOLT 4471")], own)).toEqual([]);
  });
  it("viser kun ændringer, og serverens svar læses robust", () => {
    const items = [{ key: "netto", eksempler: [], nu: "Netto KBH V", count: 3 }, { key: "wolt", eksempler: [], nu: "Wolt", count: 2 }];
    expect(nameChanges(items, { netto: "Netto", wolt: "Wolt" })).toEqual([{ key: "netto", from: "Netto KBH V", to: "Netto", count: 3 }]);
    const txt = 'Her er de:\n```json\n{"names":[{"key":"netto","name":" Netto "},{"key":"ukendt","name":"X"},{"key":"wolt","name":""}]}\n```';
    expect(parseNames(txt, new Set(["netto", "wolt"]))).toEqual({ netto: "Netto" });
    expect(parseNames("ingen json", new Set(["netto"]))).toEqual({});
  });
});
