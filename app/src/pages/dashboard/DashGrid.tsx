import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff, GripVertical, MoveHorizontal } from "lucide-react";
import { DASH_CARDS, sizeOf, type DashCardId, type useDashLayout } from "@/features/dashboard-layout";

const SPAN = { 1: "", 2: "lg:col-span-2", 3: "lg:col-span-3" } as const;
const label = (id: DashCardId) => DASH_CARDS.find((c) => c.id === id)!.label;

/**
 * Kortene på Overblik. I redigering trækkes kortene rundt direkte på siden (træk i bjælken over kortet):
 * de andre kort flytter sig med det samme, så man ser resultatet, mens man arrangerer. På mobil vises kortene lidt kortere imens.
 */
export function DashGrid({ dash, cards, editing }: { dash: ReturnType<typeof useDashLayout>; cards: Record<DashCardId, ReactNode>; editing: boolean }) {
  const { layout, move, toggle, resize } = dash;
  const [drag, setDrag] = useState<{ id: DashCardId; x: number; y: number } | null>(null);
  const grid = useRef<HTMLDivElement>(null), last = useRef({ x: 0, y: 0 });
  const ids = editing ? layout.order : layout.order.filter((id) => !layout.hidden.includes(id));

  // Rul siden, når kortet trækkes mod toppen eller bunden af skærmen
  useEffect(() => {
    if (!drag) return;
    const t = window.setInterval(() => {
      const y = last.current.y, edge = 90;
      if (y < edge) window.scrollBy(0, -Math.ceil((edge - y) / 6));
      else if (y > innerHeight - edge - 70) window.scrollBy(0, Math.ceil((y - innerHeight + edge + 70) / 6));
    }, 16);
    return () => window.clearInterval(t);
  }, [drag]);

  const over = (id: DashCardId, x: number, y: number) => {
    last.current = { x, y };
    setDrag({ id, x, y });
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-card]");
    const target = el?.dataset.card as DashCardId | undefined;
    if (!el || !target || target === id || !grid.current?.contains(el)) return;
    const r = el.getBoundingClientRect(), me = grid.current.querySelector<HTMLElement>(`[data-card="${id}"]`)?.getBoundingClientRect();
    const sameRow = me && Math.abs(me.top - r.top) < 20;
    const after = sameRow ? x > r.left + r.width / 2 : y > r.top + r.height / 2;
    const rest = layout.order.filter((k) => k !== id), pos = rest.indexOf(target) + (after ? 1 : 0);
    if (layout.order.indexOf(id) !== pos) move(id, pos);
  };

  return (
    <>
      <div ref={grid} className={`bb-stagger grid gap-4 lg:grid-flow-dense lg:grid-cols-3 ${drag ? "select-none" : ""}`}>
        {ids.map((id) => {
          const hidden = layout.hidden.includes(id), dragging = drag?.id === id;
          return (
            <div key={id} data-card={id} className={`min-w-0 ${editing ? "" : "empty:hidden"} ${SPAN[sizeOf(layout, id)]}`}>
              {editing && (
                <div className={`mb-1.5 flex items-center gap-1 rounded-xl border px-1 ${dragging ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted"}`}>
                  <span role="button" tabIndex={0} aria-label={`Træk for at flytte ${label(id)}`}
                    className="flex min-h-10 flex-1 cursor-grab touch-none items-center gap-1.5 px-1 text-sm font-medium active:cursor-grabbing"
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = { x: e.clientX, y: e.clientY }; setDrag({ id, x: e.clientX, y: e.clientY }); }}
                    onPointerMove={(e) => { if (drag?.id === id) over(id, e.clientX, e.clientY); }}
                    onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}
                    onKeyDown={(e) => {
                      const i = layout.order.indexOf(id);
                      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); move(id, Math.max(0, i - 1)); }
                      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); move(id, i + 1); }
                    }}>
                    <GripVertical size={16} className="shrink-0" /> <span className="truncate">{label(id)}</span>
                  </span>
                  <button type="button" aria-label={`Skift bredde på ${label(id)}`} className="hidden p-2 lg:block" onClick={() => resize(id)}><MoveHorizontal size={16} /></button>
                  <button type="button" aria-label={hidden ? `Vis ${label(id)}` : `Skjul ${label(id)}`} aria-pressed={!hidden} className="p-2" onClick={() => toggle(id)}>
                    {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              )}
              {hidden ? (editing && <p className="rounded-2xl border border-dashed border-border p-3 text-center text-xs text-muted-foreground">Skjult – tryk på øjet for at vise</p>)
                : <div className={editing ? `pointer-events-none max-h-56 select-none overflow-hidden rounded-2xl transition-opacity [mask-image:linear-gradient(to_bottom,black_75%,transparent)] lg:max-h-none lg:[mask-image:none] ${dragging ? "opacity-50 ring-2 ring-primary" : ""}` : ""} inert={editing || undefined}>{cards[id]}</div>}
            </div>
          );
        })}
      </div>
      {drag && (
        <div aria-hidden className="pointer-events-none fixed z-50 max-w-[60vw] -translate-x-1/2 -translate-y-[130%] truncate rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-lg"
          style={{ left: Math.min(Math.max(drag.x, 110), innerWidth - 110), top: drag.y }}>{label(drag.id)}</div>
      )}
    </>
  );
}
