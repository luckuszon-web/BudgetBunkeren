/** Fremhævede budgetposter gemt på enheden – kun brugt, indtil databaseopdatering 021 er kørt. */
import type { UserPrefs } from "@/types/finance";
import { privateKey } from "@/lib/demo-mode";

const KEY = "bb-pinned";
export function localPins(): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(privateKey(KEY)) || "[]") as string[]); } catch { return new Set(); } }
export function setLocalPin(id: string, on: boolean) {
  const s = localPins(); if (on) s.add(id); else s.delete(id);
  try { localStorage.setItem(privateKey(KEY), JSON.stringify([...s])); } catch { /* ok */ }
}
/** Er kategorien fremhævet (i databasen eller på enheden)? */
export const isPinned = (c: { id: string; pinned?: boolean }, local = localPins()) => !!c.pinned || local.has(c.id);

/** Årsbudgetter gemt på enheden – kun brugt, indtil databaseopdatering 022 er kørt. */
const YEAR_KEY = "bb-year-budgets";
export function localYearly(): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(privateKey(YEAR_KEY)) || "[]") as string[]); } catch { return new Set(); } }
export function setLocalYearly(id: string, on: boolean) {
  const s = localYearly(); if (on) s.add(id); else s.delete(id);
  try { localStorage.setItem(privateKey(YEAR_KEY), JSON.stringify([...s])); } catch { /* ok */ }
}
/** Lægger enhedens årsbudgetter oven på kategorierne fra databasen. */
export function withLocalYearly<T extends { id: string; budget_year?: boolean }>(cats: T[]): T[] {
  const y = localYearly();
  return y.size ? cats.map((c) => (y.has(c.id) && !c.budget_year ? { ...c, budget_year: true } : c)) : cats;
}

/** Kopi af de personlige indstillinger på enheden (bruges, indtil databaseopdatering 023 er kørt, og offline). */
const PREFS_KEY = "bb-prefs";
export function localPrefs(): UserPrefs { try { return JSON.parse(localStorage.getItem(privateKey(PREFS_KEY)) || "{}") as UserPrefs; } catch { return {}; } }
export function saveLocalPrefs(p: UserPrefs) { try { localStorage.setItem(privateKey(PREFS_KEY), JSON.stringify(p)); } catch { /* ok */ } }
