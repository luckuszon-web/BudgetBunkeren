// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); });

describe("Budget pr. år", () => {
  it("blyanten kan gøre en post til et årsbudget", async () => {
    const { repo } = setup("/budget");
    await screen.findByText("Kategorier med budget");
    fireEvent.click(screen.getAllByRole("button", { name: /^Ret budget for / })[0]!);
    const dlg = screen.getByRole("dialog");
    fireEvent.click(within(dlg).getByRole("radio", { name: "År" }));
    expect(within(dlg).getByText("Budget pr. år (kr.)")).toBeTruthy();
    fireEvent.change(within(dlg).getByRole("textbox"), { target: { value: "12000" } });
    fireEvent.click(within(dlg).getByRole("button", { name: "Gem" }));
    expect(repo.saveCategory).toHaveBeenCalledWith(expect.objectContaining({ monthly_budget: 12000, budget_year: true, budget_week: false }));
    expect(await screen.findByText(/Årsbudgetter 2026/)).toBeTruthy();
  });
});
