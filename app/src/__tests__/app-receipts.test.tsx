// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Kvitteringer", () => {
  it("scan → AI læser varerne → posteringen deles op i kategorier og overblikket viser varegrupperne", async () => {
    const { server, repo } = setup("/vaerktoejer");
    fireEvent.click(await screen.findByRole("button", { name: "Kvitteringer" }, { timeout: 5000 }));
    const file = new File(["x"], "kvittering.jpg", { type: "image/jpeg" });
    await act(async () => { fireEvent.change(screen.getByLabelText("Vælg billede af kvittering"), { target: { files: [file] } }); });
    const dlg = await screen.findByRole("dialog", { name: "Netto" });
    expect(server.scanReceipt).toHaveBeenCalledWith(expect.any(String), "image/jpeg", expect.arrayContaining([{ id: "1", name: "Dagligvarer" }]));
    expect(within(dlg).getByText(/Del posteringen op: Dagligvarer 1\.000 kr\., Restaurant 500 kr\./)).toBeTruthy();
    await act(async () => { fireEvent.click(within(dlg).getByRole("button", { name: "Gem" })); });
    await waitFor(() => expect(repo.saveSplits).toHaveBeenCalledWith("nov-netto", [{ category_id: "1", amount: -1000 }, { category_id: "2", amount: -500 }]));
    const overview = await screen.findByRole("region", { name: "Hvad går pengene til" });
    fireEvent.click(within(overview).getByRole("tab", { name: "Alt" }));
    expect(await within(overview).findByText("Mejeri og æg")).toBeTruthy();
    expect(within(overview).getByText("Husholdning")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("test-scans") ?? "[]")).toHaveLength(1);
  });
});
