import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "ghost" | "danger" | "soft";
const styles: Record<Variant, string> = {
  primary: "bb-btn-primary bg-primary text-primary-foreground hover:brightness-110",
  soft: "bg-accent text-accent-foreground hover:opacity-90",
  ghost: "border border-border bg-card text-foreground hover:bg-accent",
  danger: "border border-border bg-card text-destructive hover:bg-accent",
};

/** `busy` = drejende ikon i stedet for knappens ikon (og knappen kan ikke trykkes), så man kan se, at der arbejdes. */
export function Button({ variant = "ghost", icon, busy = false, children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: ReactNode; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-[color,background-color,box-shadow,transform,filter] ${busy ? "cursor-progress" : "disabled:cursor-not-allowed disabled:opacity-40"} ${styles[variant]} ${className}`}
    >
      {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}
