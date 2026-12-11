/** Rækkefølge og synlighed af kortene på Overblik – gemmes pr. enhed (egen udgave i demotilstand). */
import { useCallback, useState } from "react";
import { privateKey } from "@/lib/demo-mode";

export const DASH_CARDS = [
  { id: "hero", label: "Disponibelt" },
  { id: "score", label: "Økonomisk sundhed" },
  { id: "figures", label: "Nøgletal" },
  { id: "incomeExpense", label: "Indtægter og udgifter" },
  { id: "insights", label: "Advarsler og indsigter" },
  { id: "payday", label: "Frem til lønningsdag" },
  { id: "pace", label: "Forbrug gennem perioden" },
  { id: "forecast", label: "Prognose for næste måned" },
  { id: "donut", label: "Udgifter pr. kategori" },
  { id: "heatmap", label: "Forbrugskalender" },
] as const;
export type DashCardId = (typeof DASH_CARDS)[number]["id"];
export interface DashLayout { order: DashCardId[]; hidden: DashCardId[] }

const IDS = DASH_CARDS.map((c) => c.id) as DashCardId[];
export const DEFAULT_LAYOUT: DashLayout = { order: IDS, hidden: [] };
const KEY = "bb-dash-layout";
const isId = (x: unknown): x is DashCardId => IDS.includes(x as DashCardId);

/** Rydder op i en gemt opsætning: ukendte kort fjernes, nye kort sættes ind på deres standardplads. */
export function normalizeLayout(raw: unknown): DashLayout {
  const r = (raw ?? {}) as { order?: unknown; hidden?: unknown };
  const order = Array.isArray(r.order) ? [...new Set(r.order.filter(isId))] : [];
  for (const id of IDS) {
    if (order.includes(id)) continue;
    const before = IDS.slice(0, IDS.indexOf(id)).filter((x) => order.includes(x)).pop();
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, id);
  }
  const hidden = Array.isArray(r.hidden) ? [...new Set(r.hidden.filter(isId))] : [];
  return { order, hidden };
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
  const [layout, set] = useState<DashLayout>(loadLayout);
  const update = useCallback((l: DashLayout) => { set(l); saveLayout(l); }, []);
  return {
    layout,
    move: (id: DashCardId, to: number) => update({ ...layout, order: moveCard(layout.order, id, to) }),
    toggle: (id: DashCardId) => update({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter((x) => x !== id) : [...layout.hidden, id] }),
    reset: () => update(DEFAULT_LAYOUT),
  };
}
