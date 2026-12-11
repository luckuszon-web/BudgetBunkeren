/** Fremhævede budgetposter gemt på enheden – kun brugt, indtil databaseopdatering 021 er kørt. */
import { privateKey } from "@/lib/demo-mode";

const KEY = "bb-pinned";
export function localPins(): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(privateKey(KEY)) || "[]") as string[]); } catch { return new Set(); } }
export function setLocalPin(id: string, on: boolean) {
  const s = localPins(); if (on) s.add(id); else s.delete(id);
  try { localStorage.setItem(privateKey(KEY), JSON.stringify([...s])); } catch { /* ok */ }
}
/** Er kategorien fremhævet (i databasen eller på enheden)? */
export const isPinned = (c: { id: string; pinned?: boolean }, local = localPins()) => !!c.pinned || local.has(c.id);
