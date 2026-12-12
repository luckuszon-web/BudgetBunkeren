// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Aktier – hold øje med", () => {
  it("viser aktier med mønstre, forklarer hvorfor og lader dig følge en aktie", async () => {
    const { repo } = setup("/aktier");
    expect(await screen.findByRole("heading", { name: "Aktier" }, { timeout: 5000 })).toBeTruthy();
    const novo = await screen.findByRole("button", { name: /^Novo Nordisk/ });
    fireEvent.click(novo);
    const dlg = screen.getByRole("dialog", { name: "Novo Nordisk" });
    expect(within(dlg).getByText("Derfor er den værd at holde øje med")).toBeTruthy();
    expect(within(dlg).getByText(/ikke en anbefaling/i)).toBeTruthy();
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Følg" })); });
    await waitFor(() => expect(repo.savePrefs).toHaveBeenCalledWith(expect.objectContaining({ stockWatch: ["NOVO-B.CO"] })), { timeout: 2000 });
  });
  it("søg og følg en ny aktie", async () => {
    const { repo } = setup("/aktier");
    fireEvent.change(await screen.findByLabelText("Søg efter aktie", undefined, { timeout: 5000 }), { target: { value: "vestas" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Søg" })); });
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Følg Vestas Wind Systems A/S" })); });
    await waitFor(() => expect(repo.savePrefs).toHaveBeenCalledWith(expect.objectContaining({ stockWatch: ["VWS.CO"] })), { timeout: 2000 });
  });
});
