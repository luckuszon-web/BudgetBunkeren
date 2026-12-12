import { Link } from "@tanstack/react-router";
import { BrandMark } from "@/components/ui/BrandMark";

/** Logo + navn – tryk går til forsiden (Overblik). */
export function Logo() {
  return (
    <Link to="/" aria-label="BudgetBunkeren – gå til forsiden" className="flex min-w-0 items-center gap-2 rounded-lg">
      <BrandMark size={32} className="drop-shadow-[0_4px_12px_color-mix(in_oklch,var(--color-primary)_45%,transparent)]" decorative />
      <span className="truncate font-display text-base font-semibold tracking-[-0.02em]">BudgetBunkeren</span>
    </Link>
  );
}
