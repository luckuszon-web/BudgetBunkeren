// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";
import { ScanRowSchema } from "@/services/stock-scan-repository";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("AI-hjælp", () => {
  it("Rådgiveren får de nyeste samfundstal med", async () => {
    const { server } = setup("/raadgiver?q=Skal%20jeg%20binde%20renten%3F");
    await screen.findByLabelText("Dit spørgsmål");
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send" })); });
    await waitFor(() => expect(server.advisor).toHaveBeenCalled());
    const ctx = (server.advisor.mock.calls[0] as unknown as [unknown, { samfundsøkonomi?: { tal: { navn: string }[]; vurdering: unknown } }])[1];
    expect(ctx.samfundsøkonomi?.tal.some((t) => t.navn === "Realkredit, fast rente")).toBe(true);
    expect(ctx.samfundsøkonomi?.vurdering).toBeTruthy();
  });

  it("Rådgiveren søger aktier: høj teknisk score fra nattens scanning sendes med, og manglende vurderinger kan laves fra chatten", async () => {
    const scanRows = ["NOVO-B.CO", "DSV.CO", "MAERSK-B.CO"].map((symbol, i) => ScanRowSchema.parse({ symbol, name: symbol, currency: "DKK", price: 100, bar: "2026-11-13", score: [90, 87, 50][i], trend: "op", vol_ratio: 1 }));
    const { server } = setup("/raadgiver", { scanRows });
    await screen.findByLabelText("Dit spørgsmål");
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Find aktier med teknisk score over 85 og en købsanbefaling" })); });
    await waitFor(() => expect(server.advisor).toHaveBeenCalled());
    const ctx = (server.advisor.mock.calls[0] as unknown as [unknown, { aktier?: { hoej_teknisk_score: { symbol: string }[]; mangler_ai_vurdering: string[] } }])[1];
    expect(ctx.aktier?.hoej_teknisk_score.map((r) => r.symbol)).toEqual(["NOVO-B.CO", "DSV.CO"]);
    expect(ctx.aktier?.mangler_ai_vurdering).toEqual(["NOVO-B.CO", "DSV.CO"]);
    expect(await screen.findByRole("button", { name: /Lav AI-vurdering \(ca\. 2 min\.\)/ })).toBeTruthy();
  });

  it("Samfundsøkonomi: \"Forklar mig sammenhængen\" kalder AI én gang og husker svaret", async () => {
    const { server } = setup("/samfund");
    const box = await screen.findByRole("region", { name: "Forklaring" });
    await act(async () => { fireEvent.click(within(box).getByRole("button", { name: /Forklar mig sammenhængen/ })); });
    expect((await within(box).findByText("2,1 %")).tagName).toBe("B");
    expect(server.explainMacro).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(server.explainMacro.mock.calls[0])).not.toMatch(/måneder|budget/);
    cleanup();
    const again = setup("/samfund");
    const box2 = await screen.findByRole("region", { name: "Forklaring" });
    expect(within(box2).getByText(/ECB har hævet/)).toBeTruthy();
    expect(again.server.explainMacro).not.toHaveBeenCalled();
  });

  it("Butikker: AI foreslår pænere navne, og de valgte gemmes", async () => {
    const { server, repo } = setup("/vaerktoejer");
    fireEvent.click(await screen.findByRole("button", { name: "Butikker" }));
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Pænere navne" })); });
    const dlg = await screen.findByRole("dialog", { name: "Pænere butiksnavne" });
    const sent = (server.aiNames.mock.calls[0] as unknown as [{ eksempler: string[] }[]])[0];
    expect(sent.length).toBeGreaterThan(0);
    expect(JSON.stringify(sent)).not.toMatch(/beløb|amount|mobilepay/i);
    const boxes = await within(dlg).findAllByRole("checkbox");
    expect(boxes.length).toBe(2);
    fireEvent.click(boxes[1]!);
    fireEvent.click(within(dlg).getByRole("button", { name: "Gem 1 navne" }));
    await waitFor(() => expect(repo.savePrefs).toHaveBeenCalledWith(expect.objectContaining({ merchantNames: expect.any(Object) })), { timeout: 2000 });
    const names = (repo.savePrefs.mock.calls.at(-1) as unknown as [{ merchantNames: Record<string, string> }])[0].merchantNames;
    expect(Object.values(names)).toHaveLength(1);
    expect(Object.values(names)[0]).toMatch(/^AI /);
  });

  it("Chatknappen nederst til venstre åbner rådgiveren i et lille vindue (samme samtale som siden)", async () => {
    const { server } = setup("/budget");
    const fab = await screen.findByRole("button", { name: "Spørg rådgiveren" }, { timeout: 5000 });
    await act(async () => { fireEvent.click(fab); });
    const win = await screen.findByRole("dialog", { name: "Rådgiver" });
    const box = within(win).getByLabelText("Dit spørgsmål");
    fireEvent.change(box, { target: { value: "Hvordan går det?" } });
    await act(async () => { fireEvent.click(within(win).getByRole("button", { name: "Send" })); });
    await waitFor(() => expect(server.advisor).toHaveBeenCalled());
    expect(await within(win).findByText("Spar på Wolt")).toBeTruthy();
    fireEvent.click(within(win).getByRole("button", { name: "Luk rådgiver" }));
    expect(screen.queryByRole("dialog", { name: "Rådgiver" })).toBeNull();
    expect(JSON.parse(localStorage.getItem("advisorChat") ?? "[]")).toHaveLength(2);
  });
});
