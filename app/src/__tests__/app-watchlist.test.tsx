// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sampleData } from "@/features/__tests__/fixtures";
import { createLocalStockWatch } from "@/services/stock-watch-repository";
import { setup } from "./app-setup";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Smart Watchlist", () => {
  it("tom liste viser vej, og gamle 'Dine aktier' flyttes over", async () => {
    const data = { ...sampleData(), prefs: { stockWatch: ["NOVO-B.CO"] } };
    const { stockWatch, repo } = setup("/aktier/watchlist", { data });
    expect(await screen.findByRole("heading", { name: "Mine aktier" }, { timeout: 5000 })).toBeTruthy();
    expect(await screen.findByRole("button", { name: /Novo Nordisk/ }, { timeout: 3000 })).toBeTruthy();
    expect((await stockWatch.load()).watch.map((w) => w.symbol)).toEqual(["NOVO-B.CO"]);
    // Lageret er lokalt (testens "manglende databaseopdatering") – så ryddes de gamle prefs ikke
    expect(repo.savePrefs).not.toHaveBeenCalledWith(expect.objectContaining({ stockWatch: [] }));
    expect(screen.getByText(/gemmes kun på denne enhed/)).toBeTruthy();
  }, 15000);

  it("niveauer giver alarmer, egen kombineret alarm, slå fra og filtre", async () => {
    await createLocalStockWatch("test-watch").saveWatch({ symbol: "NOVO-B.CO", name: "Novo Nordisk A/S", currency: "DKK" });
    const { stockWatch } = setup("/aktier/watchlist");
    const row = await screen.findByRole("button", { name: /Novo Nordisk/ }, { timeout: 5000 });
    await act(async () => { fireEvent.click(row); });
    let dlg = screen.getByRole("dialog", { name: "Novo Nordisk" });
    expect(within(dlg).getByText("Ingen alarmer endnu.")).toBeTruthy();
    fireEvent.change(within(dlg).getByLabelText("Status"), { target: { value: "afventer" } });
    fireEvent.change(within(dlg).getByLabelText("Købspris (DKK)"), { target: { value: "250" } });
    fireEvent.change(within(dlg).getByLabelText("Stop-loss"), { target: { value: "200" } });
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Gem" })); });
    expect(await within(dlg).findByText("Købsniveau nået")).toBeTruthy();
    expect(within(dlg).getByText("Stop-loss ramt")).toBeTruthy();
    expect((await stockWatch.load()).watch[0]).toMatchObject({ status: "afventer", buy_price: 250, stop_loss: 200 });

    // Ny kombineret alarm: RSI krydser op over 30 OG MACD positivt kryds, ugentligt
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Ny alarm" })); });
    const ed = screen.getByRole("dialog", { name: "Ny alarm" });
    fireEvent.change(within(ed).getByLabelText("Indikator 1"), { target: { value: "rsi" } });
    fireEvent.change(within(ed).getByLabelText("Betingelse 1"), { target: { value: "crossUp" } });
    fireEvent.click(within(ed).getByRole("button", { name: "Tilføj betingelse" }));
    fireEvent.change(within(ed).getByLabelText("Indikator 2"), { target: { value: "macd" } });
    fireEvent.change(within(ed).getByLabelText("Tidsramme"), { target: { value: "weekly" } });
    expect(within(ed).getByText("RSI krydser op over 30 OG MACD: positivt kryds (bullish) (ugentligt)")).toBeTruthy();
    await act(async () => { fireEvent.click(within(ed).getByRole("button", { name: "Gem alarm" })); });
    dlg = await screen.findByRole("dialog", { name: "Novo Nordisk" });
    const title = "RSI krydser op over 30 OG MACD: positivt kryds (bullish) (ugentligt)";
    expect(within(dlg).getAllByText(title).length).toBeGreaterThan(0);
    await act(async () => { fireEvent.click(within(dlg).getByRole("switch", { name: `${title} til/fra` })); });
    await waitFor(async () => expect((await stockWatch.load()).alerts.find((a) => a.kind === "combined")).toMatchObject({ active: false, rule: { mode: "all", tf: "weekly" } }));
    expect((await stockWatch.load()).alerts).toHaveLength(3);

    fireEvent.click(within(dlg).getAllByRole("button", { name: "Luk" }).at(-1)!);
    fireEvent.click(screen.getByRole("radio", { name: "Ejede" }));
    expect(screen.getByText("Ingen aktier passer til filteret.")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Købsalarmer" }));
    expect(screen.getByRole("button", { name: /Novo Nordisk/ })).toBeTruthy();
  }, 15000);

  it("ejede aktier viser den ugentlige AI-rapport, og den kan slås fra pr. aktie", async () => {
    const report = { date: "2026-11-14", level: "kritisk", headline: "Profitvarsel", text: "Selskabet har sænket forventningerne.", points: ["Kursen faldt 12 %"] };
    await createLocalStockWatch("test-watch").saveWatch({ symbol: "NOVO-B.CO", name: "Novo Nordisk A/S", currency: "DKK", status: "ejer", report } as never);
    const { stockWatch } = setup("/aktier/watchlist");
    const row = await screen.findByRole("button", { name: /Novo Nordisk.*Kritisk/ }, { timeout: 5000 });
    fireEvent.click(screen.getByRole("radio", { name: "Kritisk" }));
    expect(screen.getByRole("button", { name: /Novo Nordisk/ })).toBeTruthy();
    await act(async () => { fireEvent.click(row); });
    const dlg = screen.getByRole("dialog", { name: "Novo Nordisk" });
    expect(within(dlg).getByText("Profitvarsel")).toBeTruthy();
    expect(within(dlg).getByText("Kursen faldt 12 %")).toBeTruthy();
    expect(within(dlg).getByRole("button", { name: "Ejer" }).getAttribute("aria-pressed")).toBe("true");
    await act(async () => { fireEvent.click(within(dlg).getByRole("switch", { name: "Ugentlig AI-rapport for denne aktie" })); });
    await waitFor(async () => expect((await stockWatch.load()).watch[0]).toMatchObject({ status: "ejer", report_muted: true }));
    expect(within(dlg).getByText("Slået fra for denne aktie")).toBeTruthy();
  }, 15000);
});
