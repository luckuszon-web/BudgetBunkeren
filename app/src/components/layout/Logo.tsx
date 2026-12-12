import { Link } from "@tanstack/react-router";
import { BrandMark } from "@/components/ui/BrandMark";

/** Logo + navn – tryk går til forsiden (Overblik). */
export function Logo() {
  return (
    <Link to="/" aria-label="BudgetBunkeren – gå til forsiden" className="flex min-w-0 items-center gap-2 rounded-lg">
      <span className="block shrink-0 rounded-[8px] shadow-[0_4px_14px_-2px_color-mix(in_oklch,var(--color-primary)_45%,transparent)]"><BrandMark size={32} className="block" decorative /></span>
      <span className="truncate font-display text-base font-semibold tracking-[-0.02em]">BudgetBunkeren</span>
    </Link>
  );
}
