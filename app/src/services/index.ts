/**
 * Indgangen til data- og sikkerhedslaget. Resten af appen importerer herfra – aldrig Supabase direkte.
 */
import { getSupabase } from "@/lib/supabase/client";
import { createAuthService } from "./auth-service";
import { createFinanceRepository, type UserData } from "./finance-repository";
import { createMacroRepository } from "./macro-repository";
import { createOfflineCache } from "./offline-cache";
import { createPlanRepository } from "./plan-repository";
import { createPotRepository } from "./pot-repository";
import { createReceiptsRepository } from "./receipts-repository";
import { createReceiptScansRepository } from "./receipt-scans-repository";
import { createServerApi } from "./server-api";
import { createSettingsRepository } from "./settings-repository";
import { createStocksRepository } from "./stocks-repository";
import { createStockAnalysisRepository } from "./stock-analysis-repository";
import { createStockWatchRepository } from "./stock-watch-repository";
import { createStockScanRepository } from "./stock-scan-repository";

export interface AppServices {
  repo: ReturnType<typeof createFinanceRepository>;
  auth: ReturnType<typeof createAuthService>;
  plan: ReturnType<typeof createPlanRepository>;
  pots: ReturnType<typeof createPotRepository>;
  settings: ReturnType<typeof createSettingsRepository>;
  server: ReturnType<typeof createServerApi>;
  receipts: ReturnType<typeof createReceiptsRepository>;
  /** Scannede kvitteringer (varelinjer, ikke billeder). */
  receiptScans: ReturnType<typeof createReceiptScansRepository>;
  /** Offentlige samfundstal fra Danmarks Statistik, ECB og FRED (ingen personlige data). */
  macro: ReturnType<typeof createMacroRepository>;
  /** Aktiekurser til "Aktier – hold øje med" (kun symboler sendes). */
  stocks: ReturnType<typeof createStocksRepository>;
  /** Fuld aktieanalyse: regnskab, nyheder og AI-vurdering (kun offentlige data). */
  stockAnalysis: ReturnType<typeof createStockAnalysisRepository>;
  /** Smart Watchlist: fulgte aktier og alarmer (serveren tjekker dem efter børsernes lukning). */
  stockWatch: ReturnType<typeof createStockWatchRepository>;
  /** Nattens scanning af ca. 700 aktier til "Find aktier" (offentlige kursdata). */
  stockScan: ReturnType<typeof createStockScanRepository>;
}
let services: AppServices | null = null;

export function getServices() {
  if (services) return services;
  const sb = getSupabase();
  const cache = createOfflineCache<UserData>();
  const repo = createFinanceRepository(sb, cache);
  const server = createServerApi(sb);
  services = {
    repo, auth: createAuthService(sb, () => cache.clearAll()), plan: createPlanRepository(sb), pots: createPotRepository(sb),
    settings: createSettingsRepository(sb), server, receipts: createReceiptsRepository(sb), receiptScans: createReceiptScansRepository(sb),
    macro: createMacroRepository(undefined, undefined, undefined, () => server.markets(), (a, t) => server.houseM2(a, t)),
    stocks: createStocksRepository((b) => server.stocks(b)),
    stockAnalysis: createStockAnalysisRepository((b) => server.stocks(b), (d) => server.analyzeStock(d)),
    stockWatch: createStockWatchRepository(sb),
    stockScan: createStockScanRepository(sb),
  };
  return services;
}

export { RepositoryError } from "./finance-repository";
export type { FinanceRepository, Period, UserData, RepositoryErrorCode } from "./finance-repository";
export type { AuthService, AuthUser } from "./auth-service";
export type { Account, CategoryDraft, TransactionPatch } from "./schemas";
export type { PlanRepository } from "./plan-repository";
export type { PotRepository } from "./pot-repository";
export type { ServerApi } from "./server-api";
export type { SettingsRepository, PushPrefs } from "./settings-repository";
export type { ReceiptsRepository, Receipt } from "./receipts-repository";
export type { ReceiptScansRepository } from "./receipt-scans-repository";
export type { StocksRepository, StockChart, StockHit } from "./stocks-repository";
export type { StockAnalysisRepository } from "./stock-analysis-repository";
export type { MacroRepository, MacroData, MacroId, MacroPoint } from "./macro-repository";
export type { AssetDraft, ChallengeDraft, GoalDraft, PotItemDraft } from "./schemas-plan";
