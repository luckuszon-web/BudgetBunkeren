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

import { parseFundamentals, parseNews } from "../../../supabase/functions/_shared/yahoo";
describe("Yahoo regnskab og nyheder (server)", () => {
  it("regnskabs-tidsserie → rækker pr. periode, valuta og EV/EBITDA", () => {
    const pt = (asOfDate: string, raw: number, currencyCode = "EUR") => ({ asOfDate, currencyCode, reportedValue: { raw } });
    const f = parseFundamentals({ timeseries: { result: [
      { meta: { type: ["annualOperatingRevenue"] }, annualOperatingRevenue: [pt("2024-12-31", 100), null, pt("2025-12-31", 120)] },
      { meta: { type: ["annualNetIncome"] }, annualNetIncome: [pt("2025-12-31", 12)] },
      { meta: { type: ["quarterlyNetIncome"] }, quarterlyNetIncome: [pt("2026-09-30", 4)] },
      { meta: { type: ["trailingEnterprisesValueEBITDARatio"] }, trailingEnterprisesValueEBITDARatio: [pt("2026-11-01", 9.123), pt("2026-11-20", 7.254)] },
      { meta: { type: ["annualUkendt"] }, annualUkendt: [pt("2025-12-31", 1)] },
    ] } });
    expect(f.currency).toBe("EUR");
    expect(f.annual).toEqual([{ date: "2024-12-31", values: { revenue: 100 } }, { date: "2025-12-31", values: { revenue: 120, netIncome: 12 } }]);
    expect(f.quarterly).toEqual([{ date: "2026-09-30", values: { netIncome: 4 } }]);
    expect(f).toMatchObject({ evEbitda: 7.25, evEbitdaDate: "2026-11-20" });
    expect(parseFundamentals(null).annual).toEqual([]);
  });
  it("nyheder: dem om aktien foretrækkes, dubletter fjernes, kun https-links", () => {
    const n = (title: string, t: number, rel: string[], link = "https://x.dk/" + t) => ({ title, providerPublishTime: t, publisher: "P", relatedTickers: rel, link });
    const news = parseNews({ news: [n("Generelt marked", 1797000000, ["AAPL"]), n("Vestas vinder ordre", 1796900000, ["VWS.CO"]), n("Vestas vinder ordre", 1796800000, ["VWS.CO"]), n("Vestas aktie falder", 1797100000, ["VWS.CO"], "javascript:alert(1)")] }, "VWS.CO");
    expect(news.map((x) => x.title)).toEqual(["Vestas aktie falder", "Vestas vinder ordre"]);
    expect(news[0]!.link).toBe("");
  });
});

describe("Yahoo: åben børs", () => {
  it("seneste dag markeres som ikke afsluttet, mens børsen er åben", () => {
    const t = 1797004771, raw = { chart: { result: [{ meta: { symbol: "X", currency: "DKK", gmtoffset: 3600, currentTradingPeriod: { regular: { start: t - 3600, end: t + 3600 } } }, timestamp: [t - 86400, t], indicators: { quote: [{ close: [1, 2] }] } }] } };
    expect(parseChart(raw, t * 1000)!.live).toBe(true);
    expect(parseChart(raw, (t + 7200) * 1000)!.live).toBeUndefined();
  });
});
