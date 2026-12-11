/** Posteringsliste, der kan åbnes fra hele appen: tryk på en kategori (eller fast udgift) → se posteringerne bag tallet. */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface TxSheetQuery {
  title: string;
  /** Kategorier ("none" = uden kategori). */
  categoryIds?: string[];
  /** Faste udgifter (modtagernøgle fra recurringKey). */
  keys?: string[];
  /** Standard: den valgte periode øverst i appen. */
  range?: "period" | "12m" | "year";
  /** Årsbudget: kalenderåret, der vises under fanen "year". */
  year?: number;
}
const Ctx = createContext<{ query: TxSheetQuery | null; open: (q: TxSheetQuery) => void; close: () => void } | null>(null);

export function TxSheetProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState<TxSheetQuery | null>(null);
  const open = useCallback((q: TxSheetQuery) => setQuery(q), []), close = useCallback(() => setQuery(null), []);
  const v = useMemo(() => ({ query, open, close }), [query, open, close]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
/** `open({ title, categoryIds })` viser listen. Uden provider (fx i små tests) gør den ingenting. */
export function useTxSheet() {
  const c = useContext(Ctx);
  return c ?? { query: null, open: () => {}, close: () => {} };
}
