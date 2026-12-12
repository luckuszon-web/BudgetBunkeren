// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CredentialsStatus } from "@/types/plan";
import { setup } from "./app-setup";

afterEach(() => { cleanup(); localStorage.clear(); });
const ID = "1a2b3c4d-1111-2222-3333-444455556666";
const PEM = "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n";
/** jsdom mangler File.text(). */
const pemFile = (name: string) => Object.assign(new File([PEM], name), { text: async () => PEM });

describe("Kom i gang: forbind din bank", () => {
  it("ny bruger: .pem-filen gemmes med ID fra filnavnet, og bank-login starter af sig selv", async () => {
    const credentialsStatus = vi.fn(async (): Promise<CredentialsStatus> => ({ available: true, owner: false, own: false, app_id: null, since: null }));
    const { server } = setup("/", { serverPatch: { credentialsStatus, startBank: vi.fn(async () => "https://bank.example/login") } });
    expect(await screen.findByText("Kom i gang: forbind din bank")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Kopiér Allowed redirect URLs" })).toBeTruthy();
    expect((screen.getByRole("button", { name: "Forbind" }) as HTMLButtonElement).disabled).toBe(true);
    credentialsStatus.mockResolvedValue({ available: true, owner: false, own: true, app_id: ID, since: null });
    fireEvent.change(screen.getByLabelText(".pem-fil"), { target: { files: [pemFile(`${ID}.pem`)] } });
    await waitFor(() => expect(server.saveCredentials).toHaveBeenCalledWith(ID, PEM));
    await waitFor(() => expect(server.startBank).toHaveBeenCalledWith("Nordea"));
  });

  it("filnavn uden ID: spørger efter Application ID", async () => {
    setup("/", { serverPatch: { credentialsStatus: vi.fn(async () => ({ available: true, owner: false, own: false, app_id: null, since: null })) } });
    fireEvent.change(await screen.findByLabelText(".pem-fil"), { target: { files: [pemFile("nøgle.pem")] } });
    expect(await screen.findByLabelText("Application ID")).toBeTruthy();
  });

  it("ejeren med fælles opsætning ser kun bank-trinnet og kan skjule vejledningen", async () => {
    setup("/");
    expect(await screen.findByText("Kom i gang: forbind din bank")).toBeTruthy();
    expect(screen.queryByLabelText(".pem-fil")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Skjul vejledningen" }));
    expect(screen.queryByText("Kom i gang: forbind din bank")).toBeNull();
  });
});
