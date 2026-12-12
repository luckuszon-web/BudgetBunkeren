/**
 * Tre måder at markere en aktie: Ejet (status "ejer" – ugentlig AI-rapport), Watchlist (status interessant/afventer – kursalarmer)
 * og Stjerne (`starred` – prioriteret øverst i overblikket). Ejet og Watchlist udelukker hinanden; stjernen kan kombineres.
 * En aktie, der kun har stjerne, har status "stjerne". Rene funktioner; testes i stock-marks.test.ts.
 */
import type { WatchDraft, WatchItem } from "@/services/schemas-stock-watch";

export interface Mark { owned: boolean; watch: boolean; star: boolean }
export type MarkKind = keyof Mark;
export const NO_MARK: Mark = { owned: false, watch: false, star: false };

export const markOf = (w: Pick<WatchItem, "status" | "starred"> | null | undefined): Mark =>
  !w ? NO_MARK : { owned: w.status === "ejer", watch: w.status === "interessant" || w.status === "afventer", star: w.starred || w.status === "stjerne" };

export type MarkStep = { save: WatchDraft; dropAlerts?: boolean } | { remove: true } | null;
/** Hvad skal gemmes, når en markering slås til/fra? `remove` = hele rækken (og alarmerne) slettes. */
export function markStep(w: WatchItem | null, kind: MarkKind, on: boolean, symbol: string, meta: { name?: string; currency?: string } = {}): MarkStep {
  const m = markOf(w), base = { symbol, ...(w ? {} : meta) };
  if (m[kind] === on) return null;
  if (kind === "star") {
    if (on) return { save: { ...base, starred: true, ...(w ? {} : { status: "stjerne" as const }) } };
    return !m.owned && !m.watch ? { remove: true } : { save: { symbol, starred: false } };
  }
  if (on) return { save: { ...base, status: kind === "owned" ? "ejer" : "interessant", ...(m.star ? { starred: true } : {}) } };
  // Slå Ejet/Watchlist fra: behold rækken som "kun stjerne", hvis den har stjerne – ellers fjernes den
  return m.star ? { save: { symbol, status: "stjerne", starred: true }, dropAlerts: kind === "watch" } : { remove: true };
}

/** Rækkefølge i "Dine aktier": stjerne først, så ejede, så watchlist. */
export const markRank = (m: Mark) => (m.star ? 0 : 3) + (m.owned ? 0 : m.watch ? 1 : 2);
