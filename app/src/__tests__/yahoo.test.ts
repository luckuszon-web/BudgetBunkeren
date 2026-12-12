import { describe, expect, it } from "vitest";
import { parseChart, parseSearch } from "../../../supabase/functions/_shared/yahoo";

describe("Yahoo-data (server)", () => {
  it("lukkekurser med børsens lokale dato; tomme dage springes over", () => {
    const raw = { chart: { result: [{ meta: { symbol: "NOVO-B.CO", longName: "Novo Nordisk A/S", currency: "DKK", fullExchangeName: "Copenhagen", regularMarketPrice: 286.55, gmtoffset: 3600 },
      timestamp: [1797004771 - 2 * 86400, 1797004771 - 86400, 1797004771], indicators: { quote: [{ close: [285.149993, null, 286.549987] }] } }] } };
    const c = parseChart(raw)!;
    expect(c).toMatchObject({ symbol: "NOVO-B.CO", name: "Novo Nordisk A/S", currency: "DKK", price: 286.55, c: [285.15, 286.55] });
    expect(c.d).toHaveLength(2);
    expect(parseChart({ chart: { result: [] } })).toBeNull();
  });
  it("søgning: kun aktier/fonde med gyldigt symbol", () => {
    const hits = parseSearch({ quotes: [{ symbol: "VWS.CO", shortname: "Vestas", exchDisp: "Copenhagen", quoteType: "EQUITY" }, { symbol: "X", quoteType: "OPTION" }, { symbol: "bad sym", quoteType: "EQUITY" }] });
    expect(hits).toEqual([{ symbol: "VWS.CO", name: "Vestas", exchange: "Copenhagen", type: "EQUITY" }]);
  });
});
