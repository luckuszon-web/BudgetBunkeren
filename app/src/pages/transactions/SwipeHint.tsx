import { useState } from "react";
import { X } from "lucide-react";

const KEY = "bb-swipe-hint";
const seen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } };

/** Vises én gang på touch-skærme: forklarer strøg på posteringer. */
export function SwipeHint() {
  const [hide, setHide] = useState(() => seen() || typeof window === "undefined" || !("ontouchstart" in window));
  if (hide) return null;
  return (
    <p className="mb-2 flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground">
      <span className="flex-1">Tip: stryg mod <b>venstre</b> for kategori, mod <b>højre</b> for engangskøb. Hold fingeren på en postering for at vælge flere.</span>
      <button type="button" aria-label="Luk tip" onClick={() => { try { localStorage.setItem(KEY, "1"); } catch { /* ok */ } setHide(true); }}><X size={14} /></button>
    </p>
  );
}
