import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Venlig tom skærm: ikon i en grøn cirkel, kort overskrift, forklaring og evt. en knap. */
export function EmptyState({ icon: Icon, title, text, action, compact = false }: { icon: LucideIcon; title: string; text?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "py-5" : "py-10"}`}>
      <span className="relative mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
        <span aria-hidden className="absolute inset-0 rounded-2xl bg-primary/10 blur-md" />
        <Icon size={26} className="relative" aria-hidden />
      </span>
      <p className="font-display font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
