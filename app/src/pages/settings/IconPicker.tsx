import { Glyph } from "@/components/ui/glyphs";
import { GLYPH_IDS, GLYPH_LABEL, glyphForName } from "@/lib/category-glyph";

/** Vælg kategoriens ikon blandt appens egne – "Automatisk" vælger ud fra navnet. Gemmes som "bb:<id>" (tom = automatisk). */
export function IconPicker({ value, name, onChange }: { value: string; name: string; onChange: (v: string) => void }) {
  const auto = glyphForName(name) ?? "tag", chosen = value.startsWith("bb:") ? value.slice(3) : null;
  const cell = (on: boolean) => `grid size-9 place-items-center rounded-lg border ${on ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:bg-accent"}`;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">Ikon</legend>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={!chosen} onClick={() => onChange("")} className={`${cell(!chosen)} w-auto gap-1 px-2 text-xs`} style={{ gridAutoFlow: "column" }}>
          <Glyph id={auto} size={16} />Auto
        </button>
        {GLYPH_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={chosen === id} aria-label={GLYPH_LABEL[id]} title={GLYPH_LABEL[id]} onClick={() => onChange(`bb:${id}`)} className={cell(chosen === id)}>
            <Glyph id={id} size={18} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
