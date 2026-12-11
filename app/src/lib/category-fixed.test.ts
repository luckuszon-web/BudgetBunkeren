import { describe, expect, it } from "vitest";
import type { Category, Transaction } from "@/types/finance";
import { detectFixedExpenses, makeClassifier, upcomingFixed } from "./finance-engine";

const cats = [{ id: "5", name: "Husleje", kind: "expense", monthly_budget: 0 }, { id: "7", name: "Abonnementer", kind: "expense", monthly_budget: 0 }] as Category[];
const tx = (id: string, date: string, amount: number, text: string, category_id: string | null = null): Transaction =>
  ({ id, account_id: "a", date, amount, text, counterparty: null, category_id, category_source: category_id ? "manual" : null });
// Huslejen har ny tekst hver måned og skifter beløb – findes ikke automatisk
const txs = [
  tx("h1", "2026-07-30", -9000, "Overførsel ref 88AB", "5"), tx("h2", "2026-08-29", -9800, "Leje Lærkehaven K12", "5"),
  tx("h3", "2026-09-30", -9800, "Betaling til udlejer XY", "5"), tx("h4", "2026-10-30", -9800, "Husleje Lærkehaven 3. sal", "5"),
  ...["07", "08", "09", "10"].map((m, i) => tx(`n${i}`, `2026-${m}-03`, -129, "NETFLIX.COM", "7")),
];
const c = makeClassifier(cats, []);

describe("faste udgifter – egne valg", () => {
  it("en kategori markeret som fast tæller med som én post med seneste måneds beløb", () => {
    expect(detectFixedExpenses(txs, "2026-11", c).some((f) => f.category_id === "5")).toBe(false);
    const r = detectFixedExpenses(txs, "2026-11", c, { cats: ["5"] });
    const rent = r.find((f) => f.key === "kat:5")!;
    expect(rent).toMatchObject({ name: "Husleje", amount: 9800, early: true });
    // Betalt 30. okt. → tæller for november, ikke "på vej"
    expect(upcomingFixed(r, "2026-11", txs.filter((t) => t.date >= "2026-11")).some((f) => f.key === "kat:5")).toBe(false);
    // I december er den på vej, indtil en postering i kategorien kommer
    expect(upcomingFixed(r, "2026-12", []).some((f) => f.key === "kat:5")).toBe(true);
    expect(upcomingFixed(r, "2026-12", [tx("x", "2026-12-01", -9800, "Ny tekst", "5")]).some((f) => f.key === "kat:5")).toBe(false);
  });
  it("en fundet post kan slås fra", () => {
    expect(detectFixedExpenses(txs, "2026-11", c).some((f) => f.key === "netflix com")).toBe(true);
    expect(detectFixedExpenses(txs, "2026-11", c, { off: ["netflix com"] }).some((f) => f.key === "netflix com")).toBe(false);
  });
});

describe("faste udgifter – kategori med småkøb og fremleje", () => {
  it("et lille køb eller en indbetaling sidst på måneden fjerner ikke huslejen", () => {
    const cats2 = [{ id: "5", name: "Bolig", kind: "expense", monthly_budget: 0 }] as Category[];
    const c2 = makeClassifier(cats2, []);
    const list = [
      tx("r8", "2026-08-01", -9800, "Husleje", "5"), tx("r9", "2026-09-01", -9800, "Leje sep", "5"), tx("r10", "2026-10-01", -9800, "Leje", "5"),
      tx("i1", "2026-10-12", -400, "IKEA", "5"), tx("f1", "2026-10-28", 2000, "Fremleje", "5"), tx("k1", "2026-10-29", -250, "Bauhaus", "5"),
      tx("r11", "2026-11-01", -9800, "Leje nov", "5"),
    ];
    const r = detectFixedExpenses(list, "2026-12", c2, { cats: ["5"] }).find((f) => f.key === "kat:5")!;
    expect(r).toBeTruthy();
    expect(r.amount).toBeGreaterThanOrEqual(9800);
    expect(r.day).toBe(1);
    expect(upcomingFixed([r], "2026-12", []).length).toBe(1);
    expect(upcomingFixed([r], "2026-12", [tx("x", "2026-12-01", -9800, "Leje dec", "5")]).length).toBe(0);
  });
});
