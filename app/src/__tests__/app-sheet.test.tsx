// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); });

describe("Tryk på en kategori → posteringerne", () => {
  it("fra Nøgletal: faste udgifter og hvor pengene går hen", async () => {
    setup("/");
    fireEvent.click(await screen.findByTestId("kpi-fixed"));
    const box = screen.getByRole("region", { name: "Om Faste udgifter" });
    fireEvent.click(within(box).getByRole("button", { name: /Se alle \d+ faste udgifter/ }));
    expect(within(box).getByText("Faste udgifter i alt pr. måned")).toBeTruthy();
    const dlg = screen.getByRole("dialog", { name: "Faste udgifter" });
    expect(within(dlg).getByText(/\d+ posteringer?/)).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("button", { name: "Færdig" }));
    fireEvent.click(screen.getByTestId("kpi-savings"));
    const box2 = screen.getByRole("region", { name: "Om Opsparingsrate" });
    expect(within(box2).getByText("Hvor pengene går hen")).toBeTruthy();
    expect(within(box2).getByText("Udgifter i alt (snit pr. måned)")).toBeTruthy();
    expect(within(screen.getByTestId("kpi-savings")).getByText(/til overs/)).toBeTruthy();
  });
  it("fra Budget: tryk på en budgetlinje viser kategoriens posteringer og kan åbne dem under Posteringer", async () => {
    setup("/budget");
    fireEvent.click((await screen.findAllByRole("button", { name: /^Se posteringer i / }))[0]!);
    const dlg = screen.getByRole("dialog");
    expect(within(dlg).getByRole("tab", { name: "12 mdr." })).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("button", { name: "Åbn i Posteringer" }));
    expect(await screen.findByRole("heading", { name: "Posteringer" })).toBeTruthy();
  });
});
