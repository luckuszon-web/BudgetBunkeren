import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Ét felt til Enable Bankings formular: navn, værdi og en Kopiér-knap. */
export function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* brugeren kan markere teksten selv */ }
  }
  return (
    <li className="flex items-center gap-2 py-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-mono text-xs select-all">{value}</p>
      </div>
      <button type="button" onClick={copy} aria-label={`Kopiér ${label}`}
        className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium hover:bg-accent">
        {done ? <Check size={14} className="text-success" /> : <Copy size={14} />}{done ? "Kopieret" : "Kopiér"}
      </button>
    </li>
  );
}
