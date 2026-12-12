// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe("Budget – Samlet", () => {
  it("viser udgifter i alt, faste og variable", async () => {
    setup("/budget");
    await screen.findByText("Udgifter i alt");
    expect(screen.getByText("Faste")).toBeTruthy();
    expect(screen.getByText("Variable")).toBeTruthy();
  });
});
