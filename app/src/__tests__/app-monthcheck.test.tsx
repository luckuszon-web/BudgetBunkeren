// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Månedens tjek", () => {
  it("gennemgår sidste måned i 4 trin og forsvinder efter Færdig", async () => {
    setup("/");
    const card = await screen.findByRole("region", { name: "Månedens tjek" });
    expect(card.textContent).toContain("oktober");
    await act(async () => { fireEvent.click(within(card).getByRole("button", { name: "Start" })); });
    const dlg = screen.getByRole("dialog", { name: /Månedens tjek/ });
    for (const h of ["1. Mangler kategori", "2. Over budget", "3. Justér budgetter"]) {
      expect(within(dlg).getByText(h)).toBeTruthy();
      await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Næste" })); });
    }
    expect(within(dlg).getByText("4. Resultat")).toBeTruthy();
    expect(dlg.textContent).toMatch(/Indtægter/);
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Færdig" })); });
    expect(screen.queryByRole("region", { name: "Månedens tjek" })).toBeNull();
    expect(localStorage.getItem("bb-prefs") ?? "").toContain("2026-10");
  });
  it("Senere skjuler kortet i sessionen", async () => {
    setup("/");
    const card = await screen.findByRole("region", { name: "Månedens tjek" });
    await act(async () => { fireEvent.click(within(card).getByRole("button", { name: "Senere" })); });
    expect(screen.queryByRole("region", { name: "Månedens tjek" })).toBeNull();
  });
});
