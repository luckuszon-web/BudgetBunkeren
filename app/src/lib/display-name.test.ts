import { describe, expect, it } from "vitest";
import { displayName, hasOwnName, setMerchantOverrides } from "./display-name";

describe("visningsnavn", () => {
  it("bruger det rensede navn – og dit eget navn for alle fra samme sted", () => {
    setMerchantOverrides({});
    expect(displayName({ text: "PAYPAL *SPOTIFY*P485 DKK 65,00 Den 23.10", counterparty: null })).toBe("Spotify");
    setMerchantOverrides({ netto: "Netto (dagligvarer)" });
    expect(displayName({ text: "NETTO 1234 KBH", counterparty: null })).toBe("Netto (dagligvarer)");
    expect(displayName({ text: "Netto Nørrebro", counterparty: null })).toBe("Netto (dagligvarer)");
    expect(hasOwnName({ text: "Wolt", counterparty: null })).toBe(false);
    setMerchantOverrides({});
  });
});
