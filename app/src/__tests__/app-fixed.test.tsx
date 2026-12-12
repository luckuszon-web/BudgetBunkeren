// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Tilpas faste udgifter", () => {
  it("en kategori kan markeres som fast og en fundet kan slås fra", async () => {
    setup("/");
    fireEvent.click(await screen.findByTestId("kpi-fixed"));
    const box = screen.getByRole("region", { name: "Om Faste udgifter" });
    await act(async () => { fireEvent.click(within(box).getByRole("button", { name: /Tilpas faste udgifter/ })); });
    const dlg = screen.getByRole("dialog", { name: "Tilpas faste udgifter" });
    const before = dlg.textContent!.match(/i alt: ([\d.]+) kr/)![1];
    const cb = within(dlg).getAllByRole("checkbox")[0]!;
    expect((cb as HTMLInputElement).checked).toBe(false);
    await act(async () => { fireEvent.click(cb); });
    expect((within(dlg).getAllByRole("checkbox")[0] as HTMLInputElement).checked).toBe(true);
    expect(localStorage.getItem("bb-prefs") ?? "").toContain("fixedCats");
    const found = within(dlg).getAllByRole("checkbox").filter((x) => (x as HTMLInputElement).checked).at(-1)!;
    await act(async () => { fireEvent.click(found); });
    expect(localStorage.getItem("bb-prefs") ?? "").toContain("fixedOff");
    expect(dlg.textContent!.match(/i alt: ([\d.]+) kr/)![1]).not.toBe(before);
  });
});
