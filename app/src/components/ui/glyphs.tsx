import type { ReactNode } from "react";
import type { GlyphId } from "@/lib/category-glyph";

/**
 * Appens egne kategori-ikoner: 24×24, én streg (1,75) med runde ender – tegnet i samme enkle stil.
 * Farven kommer fra `currentColor`, så ikonet får kategoriens farve.
 */
const dot = (cx: number, cy: number, r = 1.1) => <circle cx={cx} cy={cy} r={r} style={{ fill: "currentColor", stroke: "none" }} />;

export const GLYPHS: Record<GlyphId, ReactNode> = {
  cart: <><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="16.5" cy="19.5" r="1.3" /></>,
  food: <path d="M7 3v5.5a2 2 0 0 0 4 0V3M9 3v18M16.5 21V3c2 1.4 3 4 3 7s-1 3.5-3 3.5" />,
  cup: <path d="M5 9h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.25 2.25 0 0 1 0 4.5H16M9 3.5v2.5M12.5 3.5v2.5M4 21h13" />,
  bus: <><rect x="4.5" y="3" width="15" height="14" rx="3" /><path d="M4.5 10.5h15M7.5 17v3M16.5 17v3" />{dot(8.5, 14)}{dot(15.5, 14)}</>,
  car: <><path d="M5 13.5l1.7-4.6A2 2 0 0 1 8.6 7.6h6.8a2 2 0 0 1 1.9 1.3l1.7 4.6" /><rect x="3" y="13.5" width="18" height="4.5" rx="1.5" /><path d="M6 18v2M18 18v2" /></>,
  bike: <><circle cx="6" cy="16" r="3.5" /><circle cx="18" cy="16" r="3.5" /><path d="M6 16l3.5-7h6M18 16l-3.5-7M9.5 9l3.5 7h-7M14 6h2.5" /></>,
  home: <path d="M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-5h4v5" />,
  bolt: <path d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z" />,
  loop: <path d="M4.5 12A7.5 7.5 0 0 1 17.5 7M19.5 4v3.5H16M19.5 12A7.5 7.5 0 0 1 6.5 17M4.5 20v-3.5H8" />,
  phone: <><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 17.5h2" /></>,
  shld: <path d="M12 3l7 3v5.5c0 4.4-3 8.1-7 9.5-4-1.4-7-5.1-7-9.5V6zM9 12l2 2 4-4" />,
  bag: <path d="M5 8h14l-1 12.5H6zM9 8V6.5a3 3 0 0 1 6 0V8" />,
  care: <path d="M10.6 4.6a4.9 4.9 0 0 1 6.9 6.9l-6 6a4.9 4.9 0 0 1-6.9-6.9zM7.6 9.6l6.8 6.8" />,
  gym: <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />,
  fun: <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4zM14.5 6v2M14.5 11v2M14.5 16v2" />,
  plane: <path d="M20.5 3.5L3.5 10.5l6.5 2.8 2.8 6.7zM10 13.3l10.5-9.8" />,
  gift: <><rect x="4" y="9" width="16" height="4" rx="1" /><path d="M5.5 13v7h13v-7M12 9v11M12 9C10.5 5.5 7 5.5 7 7.4S10.5 9 12 9c1.5 0 5 .5 5-1.6S13.5 5.5 12 9" /></>,
  kid: <><circle cx="12" cy="7.5" r="3.5" /><path d="M5.5 20.5a6.5 6.5 0 0 1 13 0" /></>,
  paw: <><circle cx="6.5" cy="10.5" r="1.6" /><circle cx="10" cy="6.5" r="1.6" /><circle cx="14" cy="6.5" r="1.6" /><circle cx="17.5" cy="10.5" r="1.6" /><path d="M8.5 17.5c0-2.6 1.6-4.7 3.5-4.7s3.5 2.1 3.5 4.7c0 1.4-1 2.5-2.3 2.5-.6 0-.8-.3-1.2-.3s-.6.3-1.2.3c-1.3 0-2.3-1.1-2.3-2.5z" /></>,
  book: <path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v14H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 8h6" />,
  sofa: <path d="M5.5 11V8.5A2.5 2.5 0 0 1 8 6h8a2.5 2.5 0 0 1 2.5 2.5V11M3 13a2 2 0 0 1 4 0v1.5h10V13a2 2 0 0 1 4 0v4.5H3zM5 17.5V20M19 17.5V20" />,
  tool: <path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.4 2.4-2.6-.4-.4-2.6z" />,
  wage: <><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5z" />{dot(16, 13.5)}</>,
  plus: <><circle cx="12" cy="12" r="8.5" /><path d="M12 8.5v7M8.5 12h7" /></>,
  swap: <path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5" />,
  piggy: <><path d="M5 12.5c0-3.3 3-6 7-6s7 2.7 7 6c0 1.9-1 3.6-2.5 4.6V19.5H14V18h-4v1.5H7.5v-2.4C6 16.1 5 14.4 5 12.5zM19 11.5h1.5M10 9h3.5" />{dot(15.5, 11.5, 0.9)}</>,
  gem: <path d="M6.5 4h11L21 9.5 12 20 3 9.5zM3 9.5h18M9 9.5l3 10.5 3-10.5M9 9.5L12 4l3 5.5" />,
  fee: <><path d="M6 18L18 6" /><circle cx="7.5" cy="7.5" r="2" /><circle cx="16.5" cy="16.5" r="2" /></>,
  tax: <path d="M3.5 9L12 4l8.5 5zM4.5 20h15M6.5 11.5v5.5M10 11.5v5.5M14 11.5v5.5M17.5 11.5v5.5" />,
  card: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="1.8" /><path d="M5.8 16a2.7 2.7 0 0 1 5.4 0M14 10h4M14 13.5h3" /></>,
  dots: <>{dot(6, 12, 1.4)}{dot(12, 12, 1.4)}{dot(18, 12, 1.4)}</>,
  dice: <><rect x="4" y="4" width="16" height="16" rx="3.5" />{dot(8.5, 8.5)}{dot(15.5, 8.5)}{dot(12, 12)}{dot(8.5, 15.5)}{dot(15.5, 15.5)}</>,
  ban: <><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>,
  tag: <><path d="M3.5 12.5v-8a1 1 0 0 1 1-1h8L21 12l-8.5 8.5z" />{dot(8, 8, 1.3)}</>,
};

/** Et af appens ikoner som SVG (arver farve fra teksten). */
export function Glyph({ id, size = 18, className = "" }: { id: GlyphId; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={className}
      style={{ fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" }}>
      {GLYPHS[id]}
    </svg>
  );
}
