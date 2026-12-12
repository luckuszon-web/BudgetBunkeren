// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Samfundsøkonomi", () => {
  it("viser nøgletal, hvad det betyder for dig og kæden", async () => {
    const { macro } = setup("/samfund");
    const keys = await screen.findByRole("list", { name: "Nøgletal" });
    expect(within(keys).getByText("Styrerente")).toBeTruthy();
    expect(within(keys).getByText("Inflation")).toBeTruthy();
    expect(screen.getByText("Hvad betyder det for dig?")).toBeTruthy();
    const sum = screen.getByRole("region", { name: "Sådan går det" });
    await act(async () => { fireEvent.click(within(sum).getByRole("button", { name: /Se hvorfor/ })); });
    expect(within(sum).getByText(/Inflationen er/)).toBeTruthy();
    const chain = screen.getByRole("list", { name: "Kæden" });
    const first = within(chain).getAllByRole("button")[0]!;
    await act(async () => { fireEvent.click(first); });
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(within(chain).getAllByRole("img").length).toBeGreaterThan(0);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Hent nyeste tal" })); });
    expect(macro.load).toHaveBeenLastCalledWith(true);
  });
  it("kan findes fra Mere", async () => {
    setup("/mere");
    expect((await screen.findAllByRole("link", { name: /Samfundsøkonomi/ })).length).toBeGreaterThan(0);
  });
});
