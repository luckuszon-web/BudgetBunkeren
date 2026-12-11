import { useRef, useState, type ReactNode } from "react";

const LIMIT = 72;   // så langt skal man stryge, før handlingen udløses

/**
 * Listerække, man kan stryge til siden (kun touch): til venstre → `onLeft`, til højre → `onRight`.
 * Lodret rulning virker som normalt; vandret strøg låses først efter et tydeligt sidelæns træk.
 */
export function SwipeRow({ children, className = "", innerClass = "", left, right, disabled }: {
  children: ReactNode; className?: string; innerClass?: string; disabled?: boolean;
  left?: { label: string; icon: ReactNode; tone: string; run: () => void };
  right?: { label: string; icon: ReactNode; tone: string; run: () => void };
}) {
  const [dx, setDx] = useState(0), start = useRef<{ x: number; y: number; lock: "x" | "y" | null } | null>(null);
  const end = () => {
    if (dx <= -LIMIT) left?.run(); else if (dx >= LIMIT) right?.run();
    start.current = null; setDx(0);
  };
  const act = dx < 0 ? left : right, ready = Math.abs(dx) >= LIMIT;
  return (
    <li className={`relative overflow-hidden ${className}`}
      onTouchStart={(e) => { if (!disabled) start.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY, lock: null }; }}
      onTouchMove={(e) => {
        const s = start.current; if (!s) return;
        const mx = e.touches[0]!.clientX - s.x, my = e.touches[0]!.clientY - s.y;
        if (!s.lock && Math.hypot(mx, my) > 10) s.lock = Math.abs(mx) > Math.abs(my) * 1.3 ? "x" : "y";
        if (s.lock === "x" && ((mx < 0 && left) || (mx > 0 && right))) setDx(Math.max(-120, Math.min(120, mx)));
      }}
      onTouchEnd={end} onTouchCancel={() => { start.current = null; setDx(0); }}>
      {dx !== 0 && act && (
        <div aria-hidden className={`absolute inset-0 flex items-center px-4 text-sm font-medium ${dx < 0 ? "justify-end" : "justify-start"} ${act.tone} ${ready ? "" : "opacity-70"}`}>
          <span className={`flex items-center gap-1.5 transition-transform ${ready ? "scale-110" : ""}`}>{act.icon}{act.label}</span>
        </div>
      )}
      <div className={`relative ${innerClass.includes("bg-") ? "" : "bg-card"} ${dx === 0 ? "transition-transform" : ""} ${innerClass}`} style={{ transform: dx ? `translateX(${dx}px)` : undefined }}>{children}</div>
    </li>
  );
}
