import { useMemo } from "react";
import { categoryColors } from "@/features/category-colors";
import { useFinance } from "@/features/finance-store";
import { categoryGlyph } from "@/lib/category-glyph";
import { todayIso } from "@/lib/today";
import type { Category } from "@/types/finance";
import { Glyph } from "./glyphs";

type Cat = Pick<Category, "id"> & { name?: string; icon?: string | null };

/** Kategoriens faste farve (samme som i donut-grafen). */
function useCatColor(id: string) {
  const { derived } = useFinance();
  const color = useMemo(() => (derived ? categoryColors(derived.calcTxs, derived.classifier, todayIso()) : null), [derived]);
  return color?.(id) ?? "var(--color-muted-foreground)";
}

/**
 * Kategoriens ikon: appens eget stregikon i kategoriens farve på en svag flade i samme farve.
 * `inline` = lille ikon uden flade til brug foran et navn i lister og knapper.
 */
export function CategoryIcon({ category, inline = false, large = false }: { category: Cat; inline?: boolean; large?: boolean }) {
  const color = useCatColor(category.id), g = categoryGlyph(category);
  if (inline) return (
    <span className="mr-1.5 inline-grid size-4 shrink-0 place-items-center align-[-3px]" style={{ color }} aria-hidden>
      {"glyph" in g ? <Glyph id={g.glyph} size={16} /> : <span className="text-sm leading-none">{g.emoji}</span>}
    </span>
  );
  return (
    <span className={`grid shrink-0 place-items-center ${large ? "size-10 rounded-xl" : "size-8 rounded-[0.6rem]"}`} aria-hidden
      style={{ color, background: `color-mix(in oklch, ${color} 16%, transparent)` }}>
      {"glyph" in g ? <Glyph id={g.glyph} size={large ? 20 : 18} /> : <span className={`${large ? "text-lg" : "text-base"} leading-none`}>{g.emoji}</span>}
    </span>
  );
}
