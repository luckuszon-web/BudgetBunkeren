// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { savePin } from "@/lib/pin";
import { setup } from "./app-setup";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Ny app – det, der før kun var i den klassiske", () => {
  it("Rådgiver: sender spørgsmål med sammendrag og viser svaret formateret", async () => {
    const { server } = setup("/raadgiver?q=Hvordan%20gik%20oktober%3F");
    const box = await screen.findByLabelText("Dit spørgsmål") as HTMLTextAreaElement;
    expect(box.value).toBe("Hvordan gik oktober?");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send" })); });
    await waitFor(() => expect(server.advisor).toHaveBeenCalled());
    const [msgs, ctx] = server.advisor.mock.calls[0] as unknown as [{ content: string }[], { måneder: unknown[] }];
    expect(msgs.at(-1)!.content).toBe("Hvordan gik oktober?");
    expect(ctx.måneder.length).toBeGreaterThan(0);
    expect((await screen.findByText("mere")).tagName).toBe("B");
    expect(screen.getByText("Spar på Wolt").tagName).toBe("LI");
  });

  it("Værktøjer: kalender med grønne/røde dage og sammenlign", async () => {
    setup("/vaerktoejer");
    fireEvent.click(await screen.findByRole("button", { name: "Kalender" }));
    expect(await screen.findByText(/dage? med overskud/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Alle værktøjer" }));
    fireEvent.click(screen.getByRole("button", { name: "Sammenlign" }));
    expect(await screen.findByText("Sammenlign to måneder")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Alle værktøjer" }));
    fireEvent.click(screen.getByRole("button", { name: "Hvad nu hvis" }));
    expect(await screen.findByText(/Til overs pr. måned bagefter/)).toBeTruthy();
  });

  it("Budget: abonnementer kan markeres til opsigelse", async () => {
    const { settings } = setup("/budget");
    fireEvent.click(await screen.findByRole("button", { name: "Opsig" }));
    await waitFor(() => expect(settings.markSub).toHaveBeenCalledWith("me", expect.stringMatching(/netflix/), "cancel"));
    expect(await screen.findByText("skal opsiges")).toBeTruthy();
  });

  it("Lås med kode: appen er låst ved start og låses op med koden", async () => {
    await savePin("1234");
    setup("/");
    expect(await screen.findByRole("dialog", { name: "Skriv din kode" })).toBeTruthy();
    for (const d of ["1", "1", "1", "1"]) fireEvent.click(screen.getByRole("button", { name: d }));
    expect(await screen.findByText("Forkert kode – prøv igen.")).toBeTruthy();
    for (const d of ["1", "2", "3", "4"]) fireEvent.click(screen.getByRole("button", { name: d }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Skriv din kode" })).toBeNull());
  });

  it("Indstillinger: sundhedstjek og tema", async () => {
    setup("/indstillinger/tjek");
    expect(await screen.findByText("Natlig hentning")).toBeTruthy();
    cleanup();
    setup("/indstillinger");
    fireEvent.click(await screen.findByRole("radio", { name: "Lyst" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("bb-theme")).toBe("light");
    fireEvent.click(screen.getByRole("radio", { name: "Mørkt" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("bb-theme")).toBe("dark");
  });
});

describe("Regninger, der betales en gang imellem", () => {
  it("markeres på posteringen og vises under Budget", async () => {
    const { repo } = setup("/posteringer");
    fireEvent.change(await screen.findByLabelText("Søg i posteringer"), { target: { value: "boligforeningen" } });
    fireEvent.click((await screen.findAllByText("Boligforeningen", { selector: "p" }))[0]!);
    await act(async () => { fireEvent.change(screen.getByLabelText("Betales hver"), { target: { value: "quarterly" } }); });
    expect(repo.saveBillCadence).toHaveBeenCalledWith("boligforeningen", "quarterly");
    expect(screen.getByText(/Fordeles over månederne/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Færdig" }));
    fireEvent.click(screen.getAllByRole("link", { name: "Budget" })[0]!);
    expect(await screen.findByText("Regninger fordelt over månederne")).toBeTruthy();
    expect(screen.getByText(/Hvert kvartal/)).toBeTruthy();
  });
});

describe("Forbrug gennem perioden", () => {
  it("kan skifte mellem kun variable og alt forbrug", async () => {
    setup("/");
    const btn = await screen.findByRole("button", { name: "Alt forbrug" });
    fireEvent.click(btn);
    expect(screen.getByText(/Alt forbrug \(inkl\. faste regninger\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kun variable" }));
    expect(screen.getByText(/Variabelt forbrug \(uden faste regninger\)/)).toBeTruthy();
  });
});
