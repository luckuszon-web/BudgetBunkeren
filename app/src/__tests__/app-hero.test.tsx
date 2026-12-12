// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Til rådighed – fold ud", () => {
  it("hvert tal kan foldes ud og viser hvad det består af", async () => {
    setup("/");
    const hero = await screen.findByRole("region", { name: "Disponibelt beløb" });
    for (const [label, text] of [["Forventet indkomst", /Kommet ind indtil nu/], ["Faste regninger på vej", /ikke er trukket endnu|betalt/], ["Brugt", /Brugt pr. kategori/], ["Sat til side", /opsparing|sat til side/]] as const) {
      await act(async () => { fireEvent.click(within(hero).getByRole("button", { name: new RegExp(label) })); });
      expect(within(hero).getByRole("region", { name: "Detaljer" }).textContent).toMatch(text);
    }
    await act(async () => { fireEvent.click(within(hero).getByRole("button", { name: /Brugt/ })); });
    const first = within(within(hero).getByRole("region", { name: "Detaljer" })).getAllByRole("button")[0]!;
    await act(async () => { fireEvent.click(first); });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("periodens resultat for en tidligere måned kan foldes ud pr. kategori", async () => {
    setup("/");
    await screen.findByRole("region", { name: "Disponibelt beløb" });
    await act(async () => { fireEvent.click(screen.getAllByRole("button", { name: "Forrige periode" })[0]!); });
    const hero = await screen.findByRole("region", { name: "Periodens resultat" });
    await act(async () => { fireEvent.click(within(hero).getByRole("button", { name: /Udgifter/ })); });
    const det = within(hero).getByRole("region", { name: "Detaljer" });
    expect(det.textContent).toMatch(/Udgifter pr. kategori/);
    await act(async () => { fireEvent.click(within(det).getAllByRole("button")[0]!); });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
