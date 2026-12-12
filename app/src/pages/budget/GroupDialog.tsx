import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useFinance } from "@/features/finance-store";
import type { Category, CategoryGroup } from "@/types/finance";

/** Lav, ret og slet budgetgrupper (fx "Mad i alt" = dagligvarer + restaurant + takeaway). En post kan kun være i én gruppe. */
export function GroupDialog({ open, categories, onClose }: { open: boolean; categories: readonly Category[]; onClose: () => void }) {
  const { state, actions } = useFinance();
  const groups = state.data?.prefs?.catGroups ?? [];
  const [edit, setEdit] = useState<CategoryGroup | null>(null);
  useEffect(() => { if (open) setEdit(groups.length ? null : { id: "", name: "", categoryIds: [] }); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const taken = new Set(groups.filter((g) => g.id !== edit?.id).flatMap((g) => g.categoryIds));
  const save = () => {
    if (!edit || !edit.name.trim() || edit.categoryIds.length < 2) return;
    const g = { ...edit, name: edit.name.trim(), id: edit.id || `g${Date.now().toString(36)}` };
    actions.setPrefs({ catGroups: edit.id ? groups.map((x) => (x.id === edit.id ? g : x)) : [...groups, g] });
    setEdit(null);
  };
  const toggle = (id: string) => edit && setEdit({ ...edit, categoryIds: edit.categoryIds.includes(id) ? edit.categoryIds.filter((x) => x !== id) : [...edit.categoryIds, id] });
  return (
    <Modal open={open} onClose={onClose} title={edit ? (edit.id ? `Ret ${edit.name}` : "Ny gruppe") : "Budgetgrupper"}
      footer={edit ? <><Button onClick={() => (groups.length ? setEdit(null) : onClose())}>Tilbage</Button>
        <Button variant="primary" disabled={!edit.name.trim() || edit.categoryIds.length < 2} onClick={save}>Gem gruppe</Button></>
        : <><Button onClick={() => setEdit({ id: "", name: "", categoryIds: [] })}>Ny gruppe</Button><Button variant="primary" onClick={onClose}>Færdig</Button></>}>
      {edit ? (
        <div className="grid gap-3">
          <Label text="Navn"><Input value={edit.name} maxLength={60} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Fx Mad i alt" autoFocus /></Label>
          <p className="text-xs text-muted-foreground">Vælg mindst 2 budgetposter. De vises samlet med ét tal – og kan foldes ud.</p>
          <ul className="grid gap-1">
            {categories.map((c) => (
              <li key={c.id}>
                <label className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${taken.has(c.id) ? "opacity-50" : "hover:bg-accent"}`}>
                  <input type="checkbox" disabled={taken.has(c.id)} checked={edit.categoryIds.includes(c.id)} onChange={() => toggle(c.id)} className="h-4 w-4 accent-[var(--color-primary)]" />
                  <CategoryIcon category={c} inline />{c.name}{taken.has(c.id) && <span className="text-xs text-muted-foreground">(i en anden gruppe)</span>}
                </label>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {groups.map((g) => (
            <li key={g.id} className="flex items-center gap-2 py-2">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEdit(g)}>
                <span className="block font-medium">{g.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{g.categoryIds.map((id) => categories.find((c) => c.id === id)?.name).filter(Boolean).join(", ")}</span>
              </button>
              <button type="button" aria-label={`Slet gruppen ${g.name}`} className="rounded-lg p-2 text-muted-foreground hover:text-destructive"
                onClick={() => actions.setPrefs({ catGroups: groups.filter((x) => x.id !== g.id) })}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
