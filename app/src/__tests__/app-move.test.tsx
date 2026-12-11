// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); });

describe("Flyt posteringer fra Budget", () => {
  it("tryk på budgetlinjen → tryk på en postering → flyt til en anden budgetpost", async () => {
    const { repo } = setup("/budget");
    fireEvent.click((await screen.findAllByRole("button", { name: /^Se posteringer i / }))[0]!);
    const dlg = screen.getByRole("dialog");
    fireEvent.click(within(dlg).getAllByRole("button", { name: /^Flyt / })[0]!);
    const target = within(within(dlg).getByRole("group", { name: "Flyt til" })).getAllByRole("button")[0]!;
    fireEvent.click(target);
    await waitFor(() => expect(repo.saveTransaction).toHaveBeenCalled());
  });
  it("blyanten åbner hele kategorien (navn, ikon, budget, slet)", async () => {
    setup("/budget");
    fireEvent.click((await screen.findAllByRole("button", { name: /^Ret budget for / }))[0]!);
    const dlg = screen.getByRole("dialog");
    expect(within(dlg).getByLabelText("Navn")).toBeTruthy();
    expect(within(dlg).getByRole("button", { name: "Slet / slå sammen" })).toBeTruthy();
  });
});

describe("Foreslå budgetter", () => {
  it("opretter budgetter for kategorier uden budget", async () => {
    const { repo } = setup("/budget");
    fireEvent.click(await screen.findByRole("button", { name: "Foreslå budgetter" }));
    const dlg = screen.getByRole("dialog");
    const btn = within(dlg).getAllByRole("button").find((b) => /^Opret \d+ budgetter$/.test(b.textContent ?? ""));
    if (btn) { fireEvent.click(btn); await waitFor(() => expect(repo.saveCategory).toHaveBeenCalled()); }
    else expect(within(dlg).getByText(/ikke nok historik/)).toBeTruthy();
  });
});

describe("Budgetgrupper", () => {
  it("to poster samles i en gruppe med ét tal", async () => {
    const { repo } = setup("/budget");
    fireEvent.click(await screen.findByRole("button", { name: "Grupper" }));
    const dlg = screen.getByRole("dialog");
    fireEvent.change(within(dlg).getByLabelText("Navn"), { target: { value: "Mad i alt" } });
    within(dlg).getAllByRole("checkbox").slice(0, 2).forEach((c) => fireEvent.click(c));
    fireEvent.click(within(dlg).getByRole("button", { name: "Gem gruppe" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Færdig" }));
    const group = await screen.findByRole("button", { name: /Mad i alt/ });
    expect(group.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => expect(repo.savePrefs).toHaveBeenCalledWith(expect.objectContaining({ catGroups: [expect.objectContaining({ name: "Mad i alt" })] })), { timeout: 2000 });
  });
});
