// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Prognose", () => {
  it("\"Hvorfor dette tal?\" viser månederne og lader dig skifte til median", async () => {
    const { repo } = setup("/");
    fireEvent.click(await screen.findByRole("button", { name: /Variabelt forbrug \(snit\)/ }, { timeout: 5000 }));
    const dlg = screen.getByRole("dialog", { name: /hvorfor dette tal/i });
    expect(within(dlg).getByText(/oktober 2026/i)).toBeTruthy();
    expect(within(dlg).getByText("Snit")).toBeTruthy();
    await act(async () => { fireEvent.click(within(dlg).getByLabelText(/Brug median i stedet for snit/)); });
    expect(await within(dlg).findByText("Median (midterste måned)")).toBeTruthy();
    await waitFor(() => expect(repo.savePrefs).toHaveBeenCalledWith(expect.objectContaining({ forecastVar: "median" })), { timeout: 2000 });
  });
});
