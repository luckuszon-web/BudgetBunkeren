// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Posteringer uden kategori øverst", () => {
  it("viser én ad gangen med forslag og kan springe over / gemme", async () => {
    const { repo } = setup("/posteringer");
    const card = await screen.findByRole("region", { name: "Mangler kategori" });
    expect(within(card).getByText(/mangler kategori$/)).toBeTruthy();
    const first = within(card).getByRole("group", { name: "Forslag" }).querySelector("button")!;
    fireEvent.click(first);
    await new Promise((r) => setTimeout(r, 0));
    expect(repo.saveTransaction.mock.calls.length + repo.createRuleAndReclassify.mock.calls.length).toBeGreaterThan(0);
  });
  it("kan skjules til senere", async () => {
    setup("/posteringer");
    const card = await screen.findByRole("region", { name: "Mangler kategori" });
    fireEvent.click(within(card).getByRole("button", { name: "Senere" }));
    expect(screen.queryByRole("region", { name: "Mangler kategori" })).toBeNull();
  });
});

describe("Hurtigt valg af kategori", () => {
  it("tryk på kategorien i en postering → vælg ny", async () => {
    const { repo } = setup("/posteringer");
    fireEvent.click((await screen.findAllByRole("button", { name: /^Skift kategori for / }))[0]!);
    const dlg = screen.getByRole("dialog");
    fireEvent.click(within(dlg).getAllByRole("button").find((b) => b.className.includes("rounded-full"))!);
    await new Promise((r) => setTimeout(r, 0));
    expect(repo.saveTransaction.mock.calls.length + repo.createRuleAndReclassify.mock.calls.length).toBeGreaterThan(0);
  });
});
