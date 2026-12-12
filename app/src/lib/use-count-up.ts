import { useEffect, useRef, useState } from "react";

/** Animerer et tal op (eller ned) til `target` – fra 0 første gang, ellers fra det forrige tal. Uden animation ved "reducer bevægelse" (og i tests). */
export function useCountUp(target: number, ms = 900): number {
  const motion = typeof window !== "undefined" && typeof window.matchMedia === "function" && typeof requestAnimationFrame === "function"
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [v, setV] = useState(motion ? 0 : target);
  const from = useRef(motion ? 0 : target);
  useEffect(() => {
    if (!motion) { setV(target); return; }
    const start = performance.now(), a = from.current;
    let id = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms), e = 1 - Math.pow(1 - p, 3);
      const cur = a + (target - a) * e;
      from.current = cur; setV(cur);
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, ms, motion]);
  return v;
}
