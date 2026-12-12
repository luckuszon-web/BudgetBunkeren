/** Typer for FinanceStore (adskilt, så storen holder sig kort). */
import type { BillCadence, Category, UserPrefs } from "@/types/finance";
import type { AuthService, AuthUser, CategoryDraft, FinanceRepository } from "@/services";
import type { FinanceDerived } from "./finance-selectors";
import type { Filters, FinanceState, PeriodSelection } from "./finance-state";

export type FinanceServices = {
  repo: Pick<FinanceRepository, "fetchAllUserData" | "loadCached" | "saveTransaction" | "saveSplits" | "saveCategory" | "createRuleAndReclassify"
    | "saveTransactionsBulk" | "saveManualEntry" | "deleteTransaction" | "saveBillCadence" | "savePrefs">;
  auth: Pick<AuthService, "currentUser">;
};
export interface FinanceActions {
  refresh(): Promise<void>;
  setPeriod(p: PeriodSelection): void;
  stepPeriod(delta: number): void;
  setFilters(f: Partial<Filters>): void;
  /** `silent`: ingen besked (bruges af "Fortryd"). */
  setCategory(txId: string, categoryId: string | null, opts?: { silent?: boolean }): Promise<boolean>;
  setOneOff(txId: string, oneOff: boolean, opts?: { silent?: boolean }): Promise<boolean>;
  setNote(txId: string, note: string): Promise<boolean>;
  splitTransaction(txId: string, parts: { category_id: string; amount: number }[]): Promise<boolean>;
  saveCategory(draft: CategoryDraft): Promise<Category | null>;
  /** Fremhæv/fjern fremhævning af en budgetpost. */
  setPinned(categoryId: string, pinned: boolean): Promise<boolean>;
  createRule(keyword: string, categoryId: string): Promise<boolean>;
  /** Vælg flere: samme kategori/engangskøb på mange posteringer (optimistisk). */
  patchMany(ids: string[], patch: { category_id?: string | null; one_off?: boolean }): Promise<boolean>;
  /** Indtastet beløb (løn eller kontantkøb). */
  addManual(entry: { pay_date: string; amount: number; direction: "in" | "out"; category_id?: string | null; note?: string | null }): Promise<boolean>;
  deleteManual(id: string): Promise<boolean>;
  /** Markér en regning (modtager-nøgle) som kvartalsvis/halvårlig/årlig – null = almindelig. Fordeles i budgettet. */
  setBillCadence(key: string, cadence: BillCadence | null): Promise<boolean>;
  /** Ret personlige indstillinger (butiksnavne, grupper, skjulte kategorier, forside …). Gemmes på alle enheder. */
  setPrefs(patch: Partial<UserPrefs>): void;
  dismissToast(id: number): void;
  /** Vis en kort besked (fx fra andre sider). */
  notify(tone: "info" | "success" | "error", text: string, action?: { label: string; run: () => void }): void;
}
export interface FinanceContextValue { state: FinanceState; derived: FinanceDerived | null; user: AuthUser | null; actions: FinanceActions }

