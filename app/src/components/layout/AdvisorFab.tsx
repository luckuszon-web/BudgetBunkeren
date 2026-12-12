import { lazy, Suspense, useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, X } from "lucide-react";

const AdvisorPanel = lazy(() => import("@/pages/advisor/AdvisorPanel").then((m) => ({ default: m.AdvisorPanel })));

/** Rund chatknap nederst til venstre, der åbner rådgiveren i et lille vindue – på alle sider undtagen Rådgiver selv. */
export function AdvisorFab() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  if (path === "/raadgiver") return null;
  return (
    <>
      {open && <Suspense fallback={null}><AdvisorPanel onClose={() => setOpen(false)} /></Suspense>}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Luk rådgiver" : "Spørg rådgiveren"}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 z-[25] grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95 md:bottom-6 md:left-64">
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </>
  );
}
