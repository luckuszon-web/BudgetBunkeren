/** Rækkefølge, bredde og synlighed af kortene på Overblik – følger med på alle enheder (user_prefs), kopi på enheden. */
import { useCallback, useMemo } from "react";
import { useFinance } from "./finance-store";
import { privateKey } from "@/lib/demo-mode";

/** `size` = standardbredde på computer (1–3 af 3 kolonner). På mobil fylder alle kort hele bredden. */
export const DASH_CARDS = [
  { id: "hero", label: "Disponibelt", size: 2 },
  { id: "score", label: "Økonomisk sundhed", size: 1 },
  { id: "insights", label: "Advarsler og indsigter", size: 2 },
  { id: "payday", label: "Frem til lønningsdag", size: 1 },
  { id: "upcoming", label: "Kommende regninger", size: 1 },
  { id: "pace", label: "Forbrug gennem perioden", size: 2 },
  { id: "figures", label: "Nøgletal", size: 3 },
  { id: "incomeExpense", label: "Indtægter og udgifter", size: 3 },
  { id: "forecast", label: "Prognose for næste måned", size: 1 },
  { id: "donut", label: "Udgifter pr. kategori", size: 1 },
  { id: "heatmap", label: "Forbrugskalender", size: 1 },
] as const;
export type CardSize = 1 | 2 | 3;
export type DashCardId = (typeof DASH_CARDS)[number]["id"];
export interface DashLayout { order: DashCardId[]; hidden: DashCardId[]; sizes: Partial<Record<DashCardId, CardSize>> }

const IDS = DASH_CARDS.map((c) => c.id) as DashCardId[];
export const DEFAULT_LAYOUT: DashLayout = { order: IDS, hidden: [], sizes: {} };
export const sizeOf = (l: DashLayout, id: DashCardId): CardSize => l.sizes[id] ?? DASH_CARDS.find((c) => c.id === id)!.size;
const KEY = "bb-dash-layout";
const isId = (x: unknown): x is DashCardId => IDS.includes(x as DashCardId);

/** Rydder op i en gemt opsætning: ukendte kort fjernes, nye kort sættes ind på deres standardplads. */
export function normalizeLayout(raw: unknown): DashLayout {
  const r = (raw ?? {}) as { order?: unknown; hidden?: unknown; sizes?: unknown };
  const order = Array.isArray(r.order) ? [...new Set(r.order.filter(isId))] : [];
  for (const id of IDS) {
    if (order.includes(id)) continue;
    const before = IDS.slice(0, IDS.indexOf(id)).filter((x) => order.includes(x)).pop();
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, id);
  }
  const hidden = Array.isArray(r.hidden) ? [...new Set(r.hidden.filter(isId))] : [];
  const sizes: DashLayout["sizes"] = {};
  if (r.sizes && typeof r.sizes === "object") for (const [k, v] of Object.entries(r.sizes)) if (isId(k) && (v === 1 || v === 2 || v === 3)) sizes[k] = v;
  return { order, hidden, sizes };
}

export function loadLayout(): DashLayout {
  try { return normalizeLayout(JSON.parse(localStorage.getItem(privateKey(KEY)) ?? "null")); } catch { return DEFAULT_LAYOUT; }
}
function saveLayout(l: DashLayout) {
  try { localStorage.setItem(privateKey(KEY), JSON.stringify(l)); } catch { /* privat tilstand */ }
}

/** Flytter et kort hen på en andens plads (som ikoner på telefonen). */
export function moveCard(order: readonly DashCardId[], id: DashCardId, to: number): DashCardId[] {
  const rest = order.filter((x) => x !== id), i = Math.max(0, Math.min(to, rest.length));
  return [...rest.slice(0, i), id, ...rest.slice(i)];
}

export function useDashLayout() {
  const { state, actions } = useFinance();
  const saved = state.data?.prefs?.dashLayout;
  const layout = useMemo(() => (saved ? normalizeLayout(saved) : loadLayout()), [saved]);
  const update = useCallback((l: DashLayout) => { saveLayout(l); actions.setPrefs({ dashLayout: l }); }, [actions]);
  return {
    layout,
    move: (id: DashCardId, to: number) => update({ ...layout, order: moveCard(layout.order, id, to) }),
    toggle: (id: DashCardId) => update({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter((x) => x !== id) : [...layout.hidden, id] }),
    /** Skifter bredde på computer: 1 → 2 → 3 → 1 kolonner. */
    resize: (id: DashCardId) => update({ ...layout, sizes: { ...layout.sizes, [id]: ((sizeOf(layout, id) % 3) + 1) as CardSize } }),
    reset: () => update(DEFAULT_LAYOUT),
  };
}
