/** Aktier, appen holder øje med som standard: C25 (minus enkelte) + store udenlandske selskaber + to indeks til sammenligning. */
export const STOCK_GROUPS: { title: string; symbols: string[] }[] = [
  { title: "Danske aktier (C25)", symbols: ["NOVO-B.CO", "NSIS-B.CO", "DSV.CO", "MAERSK-B.CO", "VWS.CO", "CARL-B.CO", "ORSTED.CO", "DANSKE.CO", "COLO-B.CO",
    "GMAB.CO", "PNDORA.CO", "DEMANT.CO", "GN.CO", "ROCK-B.CO", "TRYG.CO", "NDA-DK.CO", "JYSK.CO", "ISS.CO", "AMBU-B.CO", "ZEAL.CO", "NKT.CO", "FLS.CO",
    "RBREW.CO", "BAVA.CO", "ALMB.CO"] },
  { title: "USA", symbols: ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "BRK-B", "JPM", "V", "JNJ", "KO", "PG", "XOM"] },
  { title: "Europa", symbols: ["ASML.AS", "SAP.DE", "NESN.SW", "MC.PA", "NOVN.SW"] },
  { title: "Krypto", symbols: ["BTC-USD", "ETH-USD", "SOL-USD", "XRP-USD", "BNB-USD", "DOGE-USD"] },
];
export const STOCK_INDEXES = ["^OMXC25", "^GSPC"];
export const STOCK_UNIVERSE = STOCK_GROUPS.flatMap((g) => g.symbols);
