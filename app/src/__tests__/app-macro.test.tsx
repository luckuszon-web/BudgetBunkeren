// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Samfundsøkonomi", () => {
  it("viser nøgletal, hvad det betyder for dig og kæden", async () => {
    const { macro } = setup("/samfund");
    const keys = await screen.findByRole("list", { name: "Nøgletal" });
    expect(within(keys).getByText("Styrerente")).toBeTruthy();
    expect(within(keys).getByText("Inflation")).toBeTruthy();
    expect(screen.getByText("Hvad betyder det for dig?")).toBeTruthy();
    const sum = screen.getByRole("region", { name: "Sådan går det" });
    await act(async () => { fireEvent.click(within(sum).getByRole("button", { name: /Se hvorfor/ })); });
    expect(within(sum).getByText(/Inflationen er/)).toBeTruthy();
    const chain = screen.getByRole("list", { name: "Kæden" });
    const first = within(chain).getAllByRole("button")[0]!;
    await act(async () => { fireEvent.click(first); });
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(within(chain).getAllByRole("img").length).toBeGreaterThan(0);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Hent nyeste tal" })); });
    expect(macro.load).toHaveBeenLastCalledWith(true);
  });
  it("tryk på et nøgletal viser stor graf, periode og forklaring ved højt/lavt", async () => {
    setup("/samfund");
    const keys = await screen.findByRole("list", { name: "Nøgletal" });
    await act(async () => { fireEvent.click(within(keys).getByRole("button", { name: /Inflation – se graf/ })); });
    const dlg = screen.getByRole("dialog");
    expect(within(dlg).getByText(/Normalt: 1–3 %/)).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("radio", { name: "1 år" }));
    expect(within(dlg).getByRole("radio", { name: "1 år" }).getAttribute("aria-checked")).toBe("true");
    expect(within(dlg).getByText("Laveste")).toBeTruthy();
    const high = within(dlg).getByRole("button", { name: "Hvis tallet er ekstraordinært højt" });
    if (high.getAttribute("aria-expanded") !== "true") fireEvent.click(high);
    expect(within(dlg).getByText(/æder opsparing og løn/)).toBeTruthy();
  });
  it("boligpriser: standardområder, tilføj et nyt, sammenlign og fjern", async () => {
    const { macro } = setup("/samfund");
    const list = await screen.findByRole("list", { name: "Boligpriser" });
    expect(await within(list).findByText("Ejerlejligheder · Byen København")).toBeTruthy();
    expect(within(list).getByText("Huse · Hele landet")).toBeTruthy();
    expect(await within(list).findByText("2,90 mio. kr.")).toBeTruthy();
    expect(within(list).getByText("76.054 kr./m²")).toBeTruthy();
    expect(screen.getByText("Sammenlign: stigning på et år")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Tilføj område eller boligtype" }));
    fireEvent.change(screen.getByLabelText("Område"), { target: { value: "07" } });
    expect(screen.getByText(/Omfatter bl\.a\. Odense/)).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Tilføj" })); });
    expect(await within(list).findByText("Huse · Fyn")).toBeTruthy();
    expect(macro.house).toHaveBeenCalledWith("07", "0111");
    await act(async () => { fireEvent.click(within(list).getByRole("button", { name: "Ejerlejligheder · Byen København – se graf og forklaring" })); });
    expect(within(screen.getByRole("dialog")).getByText("Ekstraordinært højt")).toBeTruthy();
    fireEvent.click(within(screen.getByRole("dialog")).getAllByRole("button", { name: "Luk" }).at(-1)!);
    await act(async () => { fireEvent.click(within(list).getByRole("button", { name: "Fjern Huse · Fyn" })); });
    expect(within(list).queryByText("Huse · Fyn")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tilføj område eller boligtype" }));
    fireEvent.change(screen.getByLabelText("Område"), { target: { value: "751" } });
    expect(screen.getByText(/For kommuner vises pris pr\. m²/)).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Tilføj" })); });
    expect(await within(list).findByText("Huse · Aarhus")).toBeTruthy();
    expect(macro.house).toHaveBeenCalledWith("751", "0111");
  });
  it("tryk på BudgetBunkeren i hjørnet går til forsiden", async () => {
    setup("/samfund");
    await screen.findByRole("list", { name: "Nøgletal" });
    await act(async () => { fireEvent.click(screen.getAllByRole("link", { name: "BudgetBunkeren – gå til forsiden" })[0]!); });
    expect(await screen.findByRole("heading", { name: "Overblik" })).toBeTruthy();
  });
  it("kan findes fra Mere", async () => {
    setup("/mere");
    expect((await screen.findAllByRole("link", { name: /Samfundsøkonomi/ })).length).toBeGreaterThan(0);
  });
});
