import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { useFinance } from "@/features/finance-store";
import { displayName, hasOwnName, nameKey } from "@/lib/display-name";
import type { Transaction } from "@/types/finance";

/**
 * Butikkens navn øverst i posteringen. Ret det én gang → gælder alle posteringer fra samme sted (nu og fremover).
 * Før man gemmer, vises hvor mange og hvilke posteringer navnet rammer, så man ikke kommer til at omdøbe noget forkert.
 */
export function NameField({ tx }: { tx: Transaction }) {
  const { state, actions } = useFinance();
  const [edit, setEdit] = useState(false), [name, setName] = useState("");
  const key = nameKey(tx), own = hasOwnName(tx);
  const hits = key ? (state.data?.transactions ?? []).filter((t) => nameKey(t) === key) : [tx];
  const examples = [...new Set(hits.map((t) => t.counterparty || t.text))].slice(0, 3);
  const save = (value: string | null) => {
    const names = { ...(state.data?.prefs?.merchantNames ?? {}) };
    if (value) names[key] = value; else delete names[key];
    actions.setPrefs({ merchantNames: names }); setEdit(false);
    actions.notify("success", value ? `${hits.length} ${hits.length === 1 ? "postering" : "posteringer"} hedder nu "${value}".` : "Navnet vises automatisk igen.");
  };
  if (!edit) return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="font-medium break-words">{displayName(tx)}</p>
        <p className="text-xs break-words text-muted-foreground">{tx.counterparty || tx.text}</p>
      </div>
      {key && !tx.manual && <button type="button" aria-label="Ret navn" onClick={() => { setName(displayName(tx)); setEdit(true); }} className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"><Pencil size={14} /></button>}
    </div>
  );
  return (
    <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save(name.trim()); }}>
      <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label="Navn" autoFocus />
      <p className="text-xs text-muted-foreground">
        Gælder {hits.length} {hits.length === 1 ? "postering" : "posteringer"} med "{key}" – og nye fremover. Fx: {examples.join(" · ")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={!name.trim()} className="min-h-9">Gem navn</Button>
        <Button className="min-h-9" onClick={() => setEdit(false)}>Fortryd</Button>
        {own && <Button className="min-h-9" onClick={() => save(null)}>Brug automatisk navn</Button>}
      </div>
    </form>
  );
}
