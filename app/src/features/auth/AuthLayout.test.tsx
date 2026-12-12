// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Input, Label, PasswordInput } from "@/components/ui/Field";
import { AuthLayout } from "./AuthLayout";

afterEach(cleanup);

describe("login på iPhone", () => {
  it("tryk på feltet eller dets label giver selv fokus (hjemmeskærms-app)", () => {
    render(<AuthLayout subtitle="x"><Label text="E-mail"><Input type="email" /></Label><Label text="Adgangskode"><PasswordInput /></Label></AuthLayout>);
    fireEvent.touchEnd(screen.getByText("E-mail"));
    expect(document.activeElement).toBe(screen.getByLabelText("E-mail"));
    fireEvent.touchEnd(screen.getByLabelText("Adgangskode"));
    expect(document.activeElement).toBe(screen.getByLabelText("Adgangskode"));
    fireEvent.touchEnd(screen.getByRole("button", { name: "Vis adgangskode" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Adgangskode"));
  });
});
