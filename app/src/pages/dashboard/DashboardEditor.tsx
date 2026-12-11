import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, GripVertical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DASH_CARDS, type DashCardId, type useDashLayout } from "@/features/dashboard-layout";

const label = (id: DashCardId) => DASH_CARDS.find((c) => c.id === id)!.label;

/** Tilpas Overblik: træk kortene rundt som apps på telefonen, skjul dem du ikke bruger. */
export function DashboardEditor({ dash, onDone }: { dash: ReturnType<typeof useDashLayout>; onDone: () => void }) {
  const { layout, move, toggle, reset } = dash;
  const [drag, setDrag] = useState<DashCardId | null>(null);
  const grid = useRef<HTMLOListElement>(null);

  const over = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-tile]");
    const to = el && grid.current?.contains(el) ? Number(el.dataset.tile) : -1;
    if (drag && to >= 0 && layout.order[to] !== drag) move(drag, to);
  };

  return (
    <section aria-label="Tilpas Overblik" className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Tilpas forsiden</h2>
          <p className="text-xs text-muted-foreground">Træk i <GripVertical size={12} className="inline" aria-hidden /> for at flytte. Tryk på øjet for at skjule et kort.</p>
        </div>
        <div className="flex gap-2">
          <Button icon={<RotateCcw size={14} />} onClick={reset}>Standard</Button>
          <Button variant="primary" onClick={onDone}>Færdig</Button>
        </div>
      </div>
      <ol ref={grid} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {layout.order.map((id, i) => {
          const hidden = layout.hidden.includes(id);
          return (
            <li key={id} data-tile={i}
              className={`flex min-h-24 flex-col justify-between rounded-xl border p-2 transition-shadow ${drag === id ? "border-primary bg-accent shadow-lg" : "border-border bg-muted"} ${hidden ? "opacity-50" : ""}`}>
              <div className="flex items-start gap-1">
                <button type="button" aria-label={`Flyt ${label(id)}`} className="-ml-1 cursor-grab touch-none p-1 text-muted-foreground active:cursor-grabbing"
                  onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(id); }}
                  onPointerMove={(e) => drag && over(e.clientX, e.clientY)}
                  onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
                  <GripVertical size={16} />
                </button>
                <span className="min-w-0 flex-1 pt-0.5 text-xs font-medium leading-snug">{label(id)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="num text-[11px] text-muted-foreground">{i + 1}</span>
                <div className="flex">
                  <button type="button" aria-label={`Flyt ${label(id)} tidligere`} disabled={i === 0} className="p-1.5 text-muted-foreground disabled:opacity-30" onClick={() => move(id, i - 1)}><ChevronLeft size={16} /></button>
                  <button type="button" aria-label={`Flyt ${label(id)} senere`} disabled={i === layout.order.length - 1} className="p-1.5 text-muted-foreground disabled:opacity-30" onClick={() => move(id, i + 1)}><ChevronRight size={16} /></button>
                  <button type="button" aria-label={hidden ? `Vis ${label(id)}` : `Skjul ${label(id)}`} aria-pressed={!hidden} className="p-1.5 text-muted-foreground" onClick={() => toggle(id)}>
                    {hidden ? <EyeOff size={16} /> : <Eye size={16} className="text-primary" />}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
