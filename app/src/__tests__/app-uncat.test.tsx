// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Posteringer uden kategori øverst", () => {
  it("viser én ad gangen med forslag og kan springe over / gemme", async () => {
    const { repo } = setup("/posteringer");
    const todo = await screen.findByRole("region", { name: "Til at ordne" });
    fireEvent.click(within(todo).getByRole("button", { name: /mangler kategori/ }));
    const card = screen.getByRole("region", { name: "Mangler kategori" });
        const first = within(card).getByRole("group", { name: "Forslag" }).querySelector("button")!;
    fireEvent.click(first);
    await new Promise((r) => setTimeout(r, 0));
    expect(repo.saveTransaction.mock.calls.length + repo.createRuleAndReclassify.mock.calls.length).toBeGreaterThan(0);
  });
  it("er foldet sammen, til man trykker", async () => {
    setup("/posteringer");
    await screen.findByRole("region", { name: "Til at ordne" });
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
