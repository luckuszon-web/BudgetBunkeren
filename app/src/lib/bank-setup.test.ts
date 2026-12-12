import { describe, expect, it } from "vitest";
import { appIdFromFileName, ebFields, siteRoot } from "./bank-setup";

describe("bank-setup", () => {
  const id = "1a2b3c4d-1111-2222-3333-444455556666";
  it("aflæser Application ID af filnavnet", () => {
    expect(appIdFromFileName(`${id}.pem`)).toBe(id);
    expect(appIdFromFileName(`${id.toUpperCase()} (1).pem`)).toBe(id);
    expect(appIdFromFileName(`privat-${id}.pem`)).toBe(id);
    expect(appIdFromFileName("nøgle.pem")).toBeNull();
  });
  it("finder sidens rod fra den nye app", () => {
    expect(siteRoot({ origin: "https://x.github.io", pathname: "/BudgetBunkeren/ny/" })).toBe("https://x.github.io/BudgetBunkeren/");
    expect(siteRoot({ origin: "http://localhost:5173", pathname: "/" })).toBe("http://localhost:5173/");
    expect(siteRoot({ origin: "https://x.io", pathname: "/a/index.html" })).toBe("https://x.io/a/");
  });
  it("laver felterne til Enable Banking", () => {
    const f = ebFields("https://x.io/a/");
    expect(f.find((x) => x.label === "Allowed redirect URLs")?.value).toBe("https://x.io/a/");
    expect(f.find((x) => x.label === "Privacy URL")?.value).toBe("https://x.io/a/privatliv.html");
  });
});
