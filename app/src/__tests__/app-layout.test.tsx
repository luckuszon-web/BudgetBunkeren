// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); });

describe("Tilpas Overblik", () => {
  it("kort kan skjules og flyttes, og opsætningen huskes", async () => {
    setup("/");
    expect(await screen.findByRole("heading", { name: "Nøgletal" })).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Tilpas forsiden" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Skjul Nøgletal" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Træk for at flytte Forbrugskalender" }), { key: "ArrowUp" });
    fireEvent.click(screen.getByRole("button", { name: "Færdig" }));
    expect(screen.queryByRole("heading", { name: "Nøgletal" })).toBeNull();
    const saved = JSON.parse(localStorage.getItem("bb-dash-layout")!);
    expect(saved.hidden).toEqual(["figures"]);
    expect(saved.order.slice(-2)).toEqual(["heatmap", "donut"]);
  });
});
