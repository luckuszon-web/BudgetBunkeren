// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { sampleData, tx } from "@/features/__tests__/fixtures";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

const data = () => {
  const d = sampleData();
  d.transactions.push(
    tx("2026-11-09", -45, "Kaffebar", "2", { id: "dup1" }), tx("2026-11-09", -45, "Kaffebar", "2", { id: "dup2" }),
    tx("2026-10-20", -800, "ZALANDO SE", "1", { id: "buy" }), tx("2026-11-02", 800, "ZALANDO SE", null, { id: "ret" }),
    ...["2026-02-10", "2026-05-10", "2026-08-10", "2026-11-10"].map((dt, i) => tx(dt, -1500, "TRYG FORSIKRING", "4", { id: `tryg${i}` })),
  );
  return d;
};

describe("Ryd op i posteringer", () => {
  it("dubletter, returvarer og regninger der kan fordeles", async () => {
    const { repo } = setup("/posteringer", { data: data() });
    const bar = await screen.findByRole("region", { name: "Til at ordne" });
    expect(bar.textContent).toMatch(/1 mulige dubletter.*1 returvarer.*1 regning /);
    await act(async () => { fireEvent.click(within(bar).getByRole("button", { name: /Ryd op/ })); });
    const dlg = screen.getByRole("dialog", { name: "Ryd op i posteringer" });
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Tæl én gang" })); });
    expect(localStorage.getItem("bb-prefs")).toContain("dup2");
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Træk fra købet" })); });
    expect(repo.saveTransaction).toHaveBeenCalled();
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: /^Fordel TRYG|^Fordel Tryg/i })); });
    expect(repo.saveBillCadence).toHaveBeenCalledWith("tryg forsikring", "quarterly");
  });
  it("Budget viser budgetkonto for fordelte regninger", async () => {
    setup("/budget", { data: { ...data(), billCadences: { "tryg forsikring": "quarterly" } } });
    expect(await screen.findByText("Budgetkonto til de store regninger")).toBeTruthy();
    expect(screen.getByText("Overfør hver måned").nextSibling?.textContent).toMatch(/500/);
  });
});

describe("Kontantkøb fra Overblik", () => {
  it("plus-knappen åbner kontant udgift med hurtigvalg af kategori", async () => {
    const { repo } = setup("/");
    fireEvent.click(await screen.findByRole("button", { name: "Tilføj kontantkøb" }));
    const dlg = screen.getByRole("dialog", { name: "Kontant udgift" });
    fireEvent.change(within(dlg).getByLabelText("Beløb (kr.)"), { target: { value: "85" } });
    const chips = within(dlg).getByRole("group", { name: "Hurtigvalg af kategori" });
    fireEvent.click(within(chips).getAllByRole("button")[0]!);
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Gem" })); });
    expect(repo.saveManualEntry).toHaveBeenCalledWith(expect.objectContaining({ amount: 85, direction: "out", category_id: expect.any(String) }));
  });
});
