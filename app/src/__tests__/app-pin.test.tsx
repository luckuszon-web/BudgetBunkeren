// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RepositoryError } from "@/services";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); });

describe("Fremhævede budgetposter", () => {
  it("☆ lægger posten øverst under 'Fremhævet' og gemmer det", async () => {
    const { repo } = setup("/budget");
    const star = (await screen.findAllByRole("button", { name: /^Fremhæv / }, { timeout: 4000 }))[0]!;
    const name = star.getAttribute("aria-label")!.replace("Fremhæv ", "");
    await act(async () => { fireEvent.click(star); });
    expect(repo.saveCategory).toHaveBeenCalledWith(expect.objectContaining({ name, pinned: true }));
    expect(screen.getByText("Fremhævet")).toBeTruthy();
    expect(screen.getByRole("button", { name: `Fjern fremhævning af ${name}` }).getAttribute("aria-pressed")).toBe("true");
  });
  it("uden databaseopdatering huskes det på enheden", async () => {
    const { repo } = setup("/budget");
    repo.saveCategory.mockRejectedValueOnce(new RepositoryError("Databasen mangler en opdatering", "missing_migration"));
    await screen.findByText("Kategorier med budget", {}, { timeout: 4000 });   // siden indlæses dovent
    await act(async () => { fireEvent.click(screen.getAllByRole("button", { name: /^Fremhæv / })[0]!); });
    expect(await screen.findByText(/huskes på denne enhed/)).toBeTruthy();
    cleanup(); setup("/budget");
    expect(await screen.findByText("Fremhævet", {}, { timeout: 4000 })).toBeTruthy();
  });
});
