/**
 * Navnet, en postering vises med: dit eget navn for butikken (hvis du har rettet det én gang), ellers det automatisk
 * rensede navn (`merchantName`). Egne navne gælder alle posteringer med samme nøgle (`groupKey` – samme første ord).
 * Navnene sættes fra FinanceStore (`setMerchantOverrides`), så alle lister bruger dem uden at skulle sende dem rundt.
 */
import type { Transaction } from "@/types/finance";
import { groupKey } from "./finance-engine";
import { merchantName } from "./merchant-name";

let overrides: Record<string, string> = {};
export const setMerchantOverrides = (m: Record<string, string> | undefined) => { overrides = m ?? {}; };

/** Nøglen for et eget butiksnavn. */
export const nameKey = (t: Pick<Transaction, "text" | "counterparty">) => groupKey(t);
export const hasOwnName = (t: Pick<Transaction, "text" | "counterparty">) => !!overrides[nameKey(t)];
/** Visningsnavn: eget navn → automatisk renset navn → rå tekst. */
export function displayName(t: Pick<Transaction, "text" | "counterparty">): string {
  const own = overrides[nameKey(t)];
  return own || merchantName(t.counterparty || t.text) || t.text;
}

/** Skjulte kategorier (vises ikke i vælgere og lister, men posteringerne beholder dem). Sættes fra FinanceStore. */
let hiddenCats = new Set<string>();
export const setHiddenCats = (ids: readonly string[] | undefined) => { hiddenCats = new Set(ids ?? []); };
export const isHiddenCat = (id: string) => hiddenCats.has(id);
