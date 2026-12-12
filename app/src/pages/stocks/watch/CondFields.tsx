import { X } from "lucide-react";
import { Input, Select } from "@/components/ui/Field";
import { IND_LABEL, OP_LABEL, defaultCond, opsOf, setOp, valuesOf } from "@/features/stock-alert-form";
import { IND_LIST, type Cond, type Ind, type Op } from "../../../../../supabase/functions/_shared/stock-alerts.ts";

/** Én betingelse i alarm-editoren: indikator, betingelse og evt. tal. */
export function CondFields({ c, i, price, onChange, onRemove }: { c: Cond; i: number; price: number | null; onChange: (c: Cond) => void; onRemove?: () => void }) {
  const n = valuesOf(c), num = (v: string) => (v === "" ? undefined : Number(v.replace(",", ".")));
  return (
    <fieldset className="grid grid-cols-2 gap-2 rounded-xl border border-border p-2">
      <legend className="sr-only">Betingelse {i + 1}</legend>
      <Select aria-label={`Indikator ${i + 1}`} value={c.ind} onChange={(e) => onChange(defaultCond(e.target.value as Ind, price))}>
        {IND_LIST.map((k) => <option key={k} value={k}>{IND_LABEL[k]}</option>)}
      </Select>
      <div className="flex gap-1">
        <Select aria-label={`Betingelse ${i + 1}`} value={c.op} onChange={(e) => onChange(setOp(c, e.target.value as Op, price))}>
          {opsOf(c.ind).map((o) => <option key={o} value={o}>{OP_LABEL[o]}</option>)}
        </Select>
        {onRemove && <button type="button" onClick={onRemove} aria-label={`Fjern betingelse ${i + 1}`} className="shrink-0 rounded-lg px-1.5 text-muted-foreground hover:text-destructive"><X size={16} /></button>}
      </div>
      {n >= 1 && <Input aria-label={`Værdi ${i + 1}`} inputMode="decimal" value={c.value ?? ""} onChange={(e) => onChange({ ...c, value: num(e.target.value) })} className="num" />}
      {n === 2 && <Input aria-label={`Værdi ${i + 1} (til)`} inputMode="decimal" value={c.value2 ?? ""} onChange={(e) => onChange({ ...c, value2: num(e.target.value) })} className="num" />}
    </fieldset>
  );
}
