// Faste lister over aktier (Yahoo-symboler) – delt af appens "Find aktier" og serverens natlige scanning (stock-scan.ts).
// S&P 500 fra github.com/datasets/s-and-p-500-companies (hentet 2026-12-12; opdatér ca. én gang om året).
/** Kryptovaluta – de største "rigtige" mønter i USD (ingen stablecoins eller indpakkede tokens). Yahoo-symboler; enkelte har et tal i navnet. */
export const CRYPTO: readonly string[] = [
  "BTC-USD", "ETH-USD", "XRP-USD", "BNB-USD", "SOL-USD", "TRX-USD", "DOGE-USD", "ADA-USD", "LINK-USD", "XLM-USD", "XMR-USD", "ZEC-USD", "LTC-USD",
  "BCH-USD", "AVAX-USD", "DOT-USD", "HBAR-USD", "SUI20947-USD", "SHIB-USD", "UNI7083-USD", "NEAR-USD", "APT21794-USD", "AAVE-USD", "ICP-USD",
  "ATOM-USD", "ETC-USD", "POL28321-USD", "ARB11841-USD", "FIL-USD", "HYPE32196-USD", "PEPE24478-USD", "RENDER-USD", "OP-USD", "KAS-USD",
];
/** Danmark – C25. */
export const DK_C25: readonly string[] = [
  "NOVO-B.CO", "NSIS-B.CO", "DSV.CO", "MAERSK-B.CO", "VWS.CO", "CARL-B.CO", "ORSTED.CO", "DANSKE.CO", "COLO-B.CO", "GMAB.CO", "PNDORA.CO", "DEMANT.CO",
  "GN.CO", "ROCK-B.CO", "TRYG.CO", "NDA-DK.CO", "JYSK.CO", "ISS.CO", "AMBU-B.CO", "ZEAL.CO", "NKT.CO", "FLS.CO", "RBREW.CO", "BAVA.CO", "ALMB.CO",
];
/** Danmark – mellemstore uden for C25. */
export const DK_MID: readonly string[] = [
  "SCHO.CO", "NETC.CO", "ALK-B.CO", "DNORD.CO", "CHEMM.CO", "HLUN-A.CO", "DFDS.CO", "NORTHM.CO", "MATAS.CO", "SOLAR-B.CO", "PAAL-B.CO", "RILBA.CO",
  "BOOZT-DKK.CO", "TIV.CO", "NTG.CO", "CBRAIN.CO", "HARB-B.CO", "STG.CO", "COLUM.CO", "BIOPOR.CO", "GJ.CO", "PARKEN.CO",
];
/** Sverige, Norge og Finland. */
export const NORDEN: readonly string[] = [
  "VOLV-B.ST", "ERIC-B.ST", "ATCO-A.ST", "INVE-B.ST", "HM-B.ST", "SEB-A.ST", "SAND.ST", "ASSA-B.ST", "ABB.ST", "AZN.ST", "EVO.ST", "HEXA-B.ST",
  "SWED-A.ST", "ESSITY-B.ST", "SKF-B.ST", "ALFA.ST", "BOL.ST", "ELUX-B.ST", "EPI-A.ST", "GETI-B.ST", "INDU-C.ST", "LATO-B.ST", "NIBE-B.ST", "SAAB-B.ST",
  "SCA-B.ST", "SHB-A.ST", "SINCH.ST", "SKA-B.ST", "TELIA.ST", "TEL2-B.ST", "LIFCO-B.ST", "ADDT-B.ST", "BEIJ-B.ST", "SECU-B.ST", "EQNR.OL", "DNB.OL",
  "MOWI.OL", "TEL.OL", "NHY.OL", "ORK.OL", "YAR.OL", "KOG.OL", "AKRBP.OL", "SALM.OL", "GJF.OL", "STB.OL", "SUBC.OL", "AKER.OL", "NOD.OL", "BAKKA.OL",
  "NOKIA.HE", "NDA-FI.HE", "SAMPO.HE", "KNEBV.HE", "NESTE.HE", "UPM.HE", "WRT1V.HE", "FORTUM.HE", "ELISA.HE", "KESKOB.HE", "STERV.HE", "ORNBV.HE",
  "METSO.HE", "VALMT.HE", "HUH1V.HE",
];
/** Store europæiske selskaber. */
export const EUROPA: readonly string[] = [
  "ASML.AS", "SAP.DE", "NESN.SW", "MC.PA", "NOVN.SW", "SIE.DE", "ALV.DE", "DTE.DE", "AIR.PA", "OR.PA", "TTE.PA", "SAN.PA", "BNP.PA", "RMS.PA", "SU.PA",
  "UBSG.SW", "ZURN.SW", "SHEL.L", "AZN.L", "HSBA.L", "ULVR.L", "RIO.L", "BP.L", "GSK.L", "ADYEN.AS", "INGA.AS", "PRX.AS", "ITX.MC", "SAN.MC", "IBE.MC",
  "ENEL.MI", "ISP.MI", "RACE.MI", "BAS.DE", "BAYN.DE", "BMW.DE", "MBG.DE", "VOW3.DE", "ADS.DE", "MUV2.DE", "IFX.DE", "DBK.DE", "RHM.DE", "DHL.DE",
  "EOAN.DE", "AI.PA", "CS.PA", "DG.PA", "KER.PA", "SAF.PA", "CAP.PA", "EL.PA", "STLAM.MI", "UCG.MI", "ENI.MI", "G.MI", "HEIA.AS", "PHIA.AS", "ASM.AS",
  "WKL.AS", "AD.AS", "BBVA.MC", "TEF.MC", "AMS.MC", "ABBN.SW", "CFR.SW", "LONN.SW", "HOLN.SW", "SREN.SW", "DGE.L", "LSEG.L", "REL.L", "BATS.L", "RR.L",
  "BA.L", "LLOY.L", "BARC.L", "NG.L", "VOD.L",
];
/** Ca. 80 kendte amerikanske selskaber (hurtig liste i appen). */
export const USA_LARGE: readonly string[] = [
  "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "BRK-B", "JPM", "V", "JNJ", "KO", "PG", "XOM", "AVGO", "LLY", "UNH", "HD", "COST", "WMT",
  "MRK", "PEP", "ABBV", "CRM", "ORCL", "AMD", "NFLX", "ADBE", "MA", "BAC", "CSCO", "ACN", "TMO", "ABT", "DHR", "MCD", "IBM", "INTU", "QCOM", "TXN",
  "AMAT", "GE", "CAT", "HON", "UNP", "LOW", "SBUX", "NKE", "DIS", "CMCSA", "VZ", "T", "PFE", "AMGN", "GILD", "BMY", "CVX", "COP", "GS", "MS", "WFC", "C",
  "BLK", "SPGI", "AXP", "PYPL", "BKNG", "UBER", "NOW", "PLTR", "PANW", "CRWD", "SHOP", "ISRG", "LMT", "RTX", "DE", "MDT", "PM", "MO", "TGT",
];
/** S&P 500 (USA). */
export const SP500: readonly string[] = [
  "MMM", "AOS", "ABT", "ABBV", "ACN", "ADBE", "AMD", "AFL", "A", "APD", "ABNB", "AKAM", "ALB", "ARE", "ALGN", "ALLE", "LNT", "ALL", "GOOGL", "GOOG",
  "MO", "AMZN", "AMCR", "AEE", "AEP", "AXP", "AIG", "AMT", "AWK", "AMP", "AME", "AMGN", "APH", "ADI", "AON", "APA", "APO", "AAPL", "AMAT", "APP", "APTV",
  "ACGL", "ADM", "ARES", "ANET", "AJG", "AIZ", "T", "ATO", "ADSK", "ADP", "AZO", "AVY", "AXON", "BKR", "BALL", "BAC", "BAX", "BDX", "BRK-B", "BBY",
  "BIIB", "BLK", "BX", "XYZ", "BE", "BNY", "BA", "BKNG", "BSX", "BMY", "AVGO", "BR", "BRO", "BF-B", "BG", "BXP", "CHRW", "CDNS", "CPT", "COF", "CAH",
  "CCL", "CARR", "CVNA", "CASY", "CAT", "CBOE", "CBRE", "CDW", "COR", "CNC", "CNP", "CF", "CRL", "SCHW", "CHTR", "CVX", "CMG", "CB", "CHD", "CIEN", "CI",
  "CINF", "CTAS", "CSCO", "C", "CFG", "CLX", "CME", "CMS", "KO", "CTSH", "COHR", "COIN", "CL", "CMCSA", "FIX", "COP", "ED", "STZ", "CEG", "COO", "CPRT",
  "GLW", "CPAY", "CSGP", "COST", "CRH", "CRWD", "CCI", "CSX", "CMI", "CVS", "DHR", "DRI", "DDOG", "DVA", "DECK", "DE", "DELL", "DAL", "DVN", "DXCM",
  "FANG", "DLR", "DG", "DLTR", "D", "DPZ", "DASH", "DOV", "DOW", "DHI", "DTE", "DUK", "DD", "ETN", "EBAY", "ECHO", "ECL", "EIX", "EW", "ELV", "EME",
  "EMR", "ETR", "EOG", "EQT", "EFX", "EQIX", "ERIE", "ESS", "EL", "EG", "EVRG", "P", "ES", "EXC", "EXE", "EXPE", "EXPD", "EXR", "XOM", "FFIV", "FDS",
  "FICO", "FAST", "FRT", "FDX", "FDXF", "FERG", "FIS", "FITB", "FSLR", "FE", "FISV", "FLEX", "F", "FTNT", "FTV", "FOXA", "FOX", "BEN", "FCX", "GRMN",
  "IT", "GE", "GEHC", "GEV", "GEN", "GNRC", "GD", "GIS", "GM", "GPC", "GILD", "GPN", "GL", "GDDY", "GS", "HAL", "HIG", "HAS", "HCA", "DOC", "HSIC",
  "HSY", "HPE", "HLT", "HD", "HONA", "HON", "HRL", "HST", "HWM", "HPQ", "HUBB", "HUM", "HBAN", "HII", "IBM", "IEX", "IDXX", "ITW", "ILMN", "INCY", "IR",
  "PODD", "INTC", "IBKR", "ICE", "IFF", "IP", "INTU", "ISRG", "IVZ", "INVH", "IQV", "IRM", "JBHT", "JBL", "JKHY", "J", "JNJ", "JCI", "JPM", "KDP", "KEY",
  "KEYS", "KMB", "KIM", "KMI", "KKR", "KLAC", "KHC", "KR", "LHX", "LH", "LRCX", "LVS", "LDOS", "LEN", "LII", "LLY", "LIN", "LYV", "LMT", "L", "LOW",
  "LULU", "LITE", "LYB", "MTB", "MPC", "MAR", "MRSH", "MLM", "MRVL", "MAS", "MA", "MKC", "MCD", "MCK", "MDT", "MRK", "META", "MET", "MTD", "MGM", "MCHP",
  "MU", "MSFT", "MAA", "MRNA", "MDLZ", "MPWR", "MNST", "MCO", "MS", "MOS", "MSI", "MSCI", "NDAQ", "NTAP", "NFLX", "NEM", "NWSA", "NWS", "NEE", "NKE",
  "NI", "NDSN", "NSC", "NTRS", "NOC", "NCLH", "NRG", "NUE", "NVDA", "NVR", "NXPI", "ORLY", "OXY", "OKTA", "ODFL", "OMC", "ON", "OKE", "ORCL", "OTIS",
  "PCAR", "PKG", "PLTR", "PANW", "PH", "PAYX", "PYPL", "PNR", "PEP", "PFE", "PCG", "PM", "PSX", "PNW", "PNC", "PPG", "PPL", "PFG", "PG", "PGR", "PLD",
  "PRU", "PTC", "PEG", "PSA", "PHM", "Q", "QCOM", "PWR", "DGX", "RL", "RJF", "RDDT", "O", "REG", "REGN", "RF", "RSG", "RMD", "RVTY", "HOOD", "RKT",
  "ROK", "ROL", "ROP", "ROST", "RCL", "RTX", "SPGI", "CRM", "SNDK", "SBAC", "SLB", "STX", "SRE", "NOW", "SN", "SHW", "SPG", "SKYD", "SWKS", "SJM", "SW",
  "SNA", "SOLV", "SO", "LUV", "SWK", "SBUX", "STT", "STLD", "STE", "SYK", "SMCI", "SYF", "SNPS", "SYY", "TMUS", "TROW", "TTWO", "TPR", "TRGP", "TGT",
  "TEL", "TDY", "TER", "TSLA", "TXN", "TPL", "TXT", "TMO", "TJX", "TKO", "TSCO", "TT", "TDG", "TRV", "TRMB", "TFC", "TWLO", "TYL", "TSN", "USB", "UBER",
  "UDR", "ULTA", "UNP", "UAL", "UPS", "URI", "UNH", "UHS", "VLO", "VEEV", "VTR", "VLTO", "VRSN", "VRSK", "VZ", "VRTX", "VRT", "VTRS", "VICI", "V", "VST",
  "VMRK", "VMC", "VYLR", "WRB", "GWW", "WAB", "WMT", "DIS", "WM", "WAT", "WEC", "WFC", "WELL", "WST", "WDC", "WY", "WSM", "WMB", "WTW", "WDAY", "WYNN",
  "XEL", "XYL", "YUM", "ZBRA", "ZBH", "ZTS",
];
