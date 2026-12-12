// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DK_C25 } from "../../../supabase/functions/_shared/stock-lists.ts";
import { ScanRowSchema } from "@/services/stock-scan-repository";
import { setup } from "./app-setup";
import { resetScreener } from "@/pages/stocks/ScreenerPage";

beforeEach(() => { localStorage.clear(); resetScreener(); });
afterEach(cleanup);

describe("Aktier – hold øje med", () => {
  it("viser aktier med mønstre, forklarer hvorfor og lader dig følge en aktie", async () => {
    const { stockWatch } = setup("/aktier");
    expect(await screen.findByRole("heading", { name: "Aktier" }, { timeout: 5000 })).toBeTruthy();
    const novo = await screen.findByRole("button", { name: /^\d+ teknisk Novo Nordisk/ });
    fireEvent.click(novo);
    const dlg = screen.getByRole("dialog", { name: "Novo Nordisk" });
    expect(within(dlg).getByText("Derfor er den værd at holde øje med")).toBeTruthy();
    expect(within(dlg).getByText(/ikke en anbefaling/i)).toBeTruthy();
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Watchlist" })); });
    await waitFor(async () => expect((await stockWatch.load()).watch.map((w) => w.symbol)).toEqual(["NOVO-B.CO"]), { timeout: 2000 });
    expect((await stockWatch.load()).watch[0]).toMatchObject({ name: "Novo Nordisk A/S", currency: "DKK", status: "interessant" });
    // Ejer udelukker Watchlist; stjernen kan lægges oveni
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Ejer" })); });
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Stjerne" })); });
    await waitFor(async () => expect((await stockWatch.load()).watch[0]).toMatchObject({ status: "ejer", starred: true }));
    expect(within(dlg).getByRole("button", { name: "Watchlist" }).getAttribute("aria-pressed")).toBe("false");
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Ejer" })); });
    await waitFor(async () => expect((await stockWatch.load()).watch[0]).toMatchObject({ status: "stjerne", starred: true }));
  });
  it("søg: tryk på rækken viser aktien, og de tre knapper markerer den", async () => {
    const { stockWatch } = setup("/aktier");
    fireEvent.change(await screen.findByLabelText("Søg efter aktie", undefined, { timeout: 5000 }), { target: { value: "vestas" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Søg" })); });
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Watchlist: Vestas Wind Systems A/S" })); });
    await waitFor(async () => expect((await stockWatch.load()).watch.map((w) => w.symbol)).toEqual(["VWS.CO"]), { timeout: 2000 });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Stjerne: Vestas Wind Systems A/S" })); });
    await waitFor(async () => expect((await stockWatch.load()).watch[0]).toMatchObject({ status: "interessant", starred: true }));
    expect(screen.getByRole("button", { name: "Stjerne: Vestas Wind Systems A/S" }).getAttribute("aria-pressed")).toBe("true");
    // Tryk på rækken åbner graf og info
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Vis Vestas Wind Systems A/S" })); });
    const dlg = await screen.findByRole("dialog");
    expect(within(dlg).getByRole("group", { name: "Markér aktien" })).toBeTruthy();
  });
  it("fuld analyse: teknisk med det samme, samlet vurdering med point, konflikter og konklusion – og gemmes til sammenligning", async () => {
    setup("/aktier/analyse?s=NOVO-B.CO");
    expect(await screen.findByRole("heading", { name: "Novo Nordisk" }, { timeout: 5000 })).toBeTruthy();
    expect(await screen.findByText("1. Teknisk analyse")).toBeTruthy();
    expect(screen.getByText(/SMA 50\/200 – trend/)).toBeTruthy();
    expect(await screen.findByText("Novo cuts outlook")).toBeTruthy();
    expect(screen.getByText("EV/EBITDA")).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Lav samlet vurdering" })); });
    expect(await screen.findByText("Samlet score")).toBeTruthy();
    expect(screen.getAllByText("Afvent").length).toBeGreaterThan(0);
    expect(screen.getByText(/Stærk virksomhed – men aktien virker dyr/)).toBeTruthy();
    expect(screen.getByText("Muligt købspunkt")).toBeTruthy();
    expect(screen.getByText(/300,00–320,00 DKK/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Om virksomheden" })).toBeTruthy();
    expect(screen.getByText("Førende inden for GLP-1")).toBeTruthy();
    expect(screen.getByText("Eli Lilly")).toBeTruthy();
    expect(screen.getByText((_, el) => el?.tagName === "P" && /negativ · langsigtet · fakta/.test(el.textContent ?? ""))).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("bb-stock-analyses")!)[0].symbol).toBe("NOVO-B.CO");
  });
  it("alarmforslag uden AI: købsniveau, RSI, MACD, kursmål og stop-loss som kort – ét tryk aktiverer", async () => {
    const { stockWatch } = setup("/aktier/analyse?s=NOVO-B.CO");
    expect(await screen.findByText("Foreslåede alarmer", undefined, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByText("1. Interessant købsniveau")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aktivér købsalarm" })).toBeTruthy();
    expect(screen.getByText("MACD bullish crossover")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aktivér kursmålsalarm" })).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Aktivér MACD-alarm" })); });
    await waitFor(async () => expect((await stockWatch.load()).alerts.map((a) => a.rule.conds[0]!.ind)).toEqual(["macd"]));
    expect(screen.queryByText("MACD bullish crossover")).toBeNull();
    expect(screen.getByRole("status").textContent).toMatch(/1 alarm er aktiveret/);
    fireEvent.click(screen.getByRole("tab", { name: "Teknisk" }));
    expect(screen.getByRole("tab", { name: "Teknisk", selected: true })).toBeTruthy();
  });
  it("AI-forslag til alarmer: ret tal, aktivér alle (aktien følges) – ny analyse foreslår ændringer og viser hvad der flyttede sig", async () => {
    const { stockWatch } = setup("/aktier/analyse?s=NOVO-B.CO");
    await screen.findByText("EV/EBITDA", undefined, { timeout: 5000 });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Lav samlet vurdering" })); });
    expect(await screen.findByText("Foreslåede alarmer")).toBeTruthy();
    expect(screen.queryByText("Ugyldig")).toBeNull();
    expect(screen.getByText("RSI krydser op over 30 OG MACD: positivt kryds (bullish)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ret tal for Købszone" }));
    fireEvent.change(screen.getByLabelText("Købszone: tal 1"), { target: { value: "305" } });
    expect(screen.getByText("Kurs mellem 305 DKK og 320 DKK")).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Aktivér alle anbefalede alarmer" })); });
    await waitFor(() => expect(screen.queryByText("Foreslåede alarmer")).toBeNull());
    const d = await stockWatch.load();
    expect(d.watch.map((w) => w.symbol)).toEqual(["NOVO-B.CO"]);
    expect(d.alerts.map((a) => [a.title, a.source, a.priority, a.expires_at])).toEqual(expect.arrayContaining([["Købszone", "ai", "hoej", "2027-02-14"], ["Momentum vender", "ai", "normal", null]]));
    expect(d.alerts.find((a) => a.title === "Købszone")!.rule.conds[0]).toEqual({ ind: "price", op: "between", value: 305, value2: 320 });

    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Lav ny vurdering" })); });
    expect(await screen.findByText("Forslag til dine alarmer")).toBeTruthy();
    expect(screen.getAllByRole("status").some((e) => /samlet score \d+ → \d+/.test(e.textContent ?? ""))).toBe(true);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Godkend" })); });
    await waitFor(async () => expect((await stockWatch.load()).alerts.some((a) => a.rule.conds[0]!.value === 280)).toBe(true));
    expect(screen.queryByText("Forslag til dine alarmer")).toBeNull();
  }, 15000);
  it("score på oversigten og sortering efter højeste score (samlet før teknisk)", async () => {
    localStorage.setItem("bb-stock-analyses", JSON.stringify([{ symbol: "DSV.CO", name: "DSV", currency: "DKK", date: "2026-11-10", price: 1, technical: 90,
      ai: { recommendation: "Køb", summary: "", areas: Object.fromEntries(["regnskab", "nyheder", "marked", "vaerdi"].map((k) => [k, { score: 90, data: "god", text: "" }])),
        technical: "", fundamental: "", shortTerm: "", longTerm: "", risks: [], buyZone: { low: 0, high: 0, text: "" }, confidence: { score: 7, text: "" }, news: [], missing: [] } }]));
    setup("/aktier");
    fireEvent.click(await screen.findByRole("radio", { name: "Højeste score" }, { timeout: 5000 }));
    expect(localStorage.getItem("bb-stock-sort")).toBe("score");
    const group = screen.getByRole("button", { name: /^Danske aktier/ });
    fireEvent.click(group);
    const rows = within(group.closest("section")!).getAllByRole("button", { name: /^\d+ (samlet|teknisk) / });
    expect(rows[0]!.textContent).toMatch(/^90samlet.*DSV/);
    const nums = rows.slice(1).map((r) => Number(/^(\d+)/.exec(r.textContent ?? "")![1]));
    expect(nums).toEqual([...nums].sort((a, b) => b - a));
  });
  it("screener: finder aktier i de valgte lister og viser de højeste scorer først", async () => {
    const { stocks } = setup("/aktier/find");
    // Kun Danmark C25 + mellemstore (fjern de øvrige standardlister)
    for (const n of [/^Norden/, /^Europa/, /^USA – store/]) fireEvent.click(await screen.findByRole("button", { name: n }, { timeout: 5000 }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Find aktier" })); });
    expect(await screen.findByText(/Viser \d+ af \d+ · \d+ aktier gennemgået/)).toBeTruthy();
    const rows = screen.getAllByRole("button", { name: /^\d+ (samlet|teknisk) / });
    const nums = rows.map((r) => Number(/^(\d+)/.exec(r.textContent ?? "")![1]));
    expect(nums).toEqual([...nums].sort((a, b) => b - a));
    expect(stocks).toBeTruthy();
    // Filtrene virker med det samme; intet over 85 → forklaring + nulstil
    fireEvent.click(screen.getByRole("radio", { name: /^85\+/ }));
    expect(screen.queryAllByRole("button", { name: /^\d+ (samlet|teknisk) / }).length).toBeLessThan(rows.length);
    if (!screen.queryAllByRole("button", { name: /^\d+ (samlet|teknisk) / }).length) {
      expect(screen.getByText(/den højeste har \d+/)).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Nulstil filtre" }));
      expect(screen.getAllByRole("button", { name: /^\d+ (samlet|teknisk) / }).length).toBe(rows.length);
    }
    // Søg igen henter nye kurser
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Søg igen med nye kurser" })); });
    expect(await screen.findByText(/aktier gennemgået/)).toBeTruthy();
  });
  it("screener med nattens scanning: faste lister vises med det samme, kun det manglende hentes nu, og høj volumen kan filtreres", async () => {
    const scanRows = DK_C25.slice(1).map((symbol, i) => ScanRowSchema.parse({ symbol, name: symbol, currency: "DKK", price: 100 + i, bar: "2026-11-13", score: 40 + i, trend: i % 2 ? "op" : "ned", vol_ratio: i === 3 ? 2.4 : 1 }));
    const { stocks } = setup("/aktier/find", { scanRows });
    const scan = vi.spyOn(stocks, "scan");
    expect(await screen.findByText(/Nattens scanning dækker 24 aktier/, undefined, { timeout: 5000 })).toBeTruthy();
    // Kun Danmark C25: slå de andre standardlister fra
    for (const n of [/^Danmark – mellemstore/, /^Norden/, /^Europa/, /^USA – store/, /^USA – S&P 500/]) fireEvent.click(screen.getByRole("button", { name: n }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Find aktier" })); });
    expect(await screen.findByText(/24 aktier fra nattens scanning \(lukkekurser 2026-11-13\) \+ 1 hentet nu/)).toBeTruthy();
    expect(scan.mock.calls[0]![0]).toEqual([DK_C25[0]]);
    fireEvent.click(screen.getByRole("button", { name: /^Høj volumen \(1\)/ }));
    expect(screen.getAllByRole("button", { name: /^\d+ (samlet|teknisk) / })).toHaveLength(1);
    expect(screen.getByText("vol. 2,4×")).toBeTruthy();
  });
});
