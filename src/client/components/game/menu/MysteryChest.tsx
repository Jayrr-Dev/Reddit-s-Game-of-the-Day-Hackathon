// ===================================================================
// MYSTERY CHEST
// The Pandora's Box picture: shop counter, reveal, Inventory and the
// Daily Run draft bar all draw the same two-piece reliquary.
// ===================================================================
import { useId } from 'react';

/** A two-piece reliquary, shared by the counter and the animated reveal. */
export function MysteryChest({ className }: { className?: string }) {
  const paint = useId();
  return <svg className={'shop-mystery-art' + (className ? ' ' + className : '')} viewBox="0 0 72 64" aria-hidden="true">
    <defs>
      <linearGradient id={paint} x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#663c51"/><stop offset=".52" stopColor="#342137"/><stop offset="1" stopColor="#130d19"/></linearGradient>
    </defs>
    <ellipse cx="36" cy="55" rx="27" ry="5" fill="#100b16" />
    <path d="M10 31h52l-5 19-21 7-21-7Z" fill={`url(#${paint})`} stroke="#b48b60" strokeWidth="1.3" />
    <path d="m13 36 7 11 16 6 16-6 7-11M21 36l3 14m27-14-3 14" fill="none" stroke="#a97654" strokeWidth="1.1" />
    <path d="m36 36 6 6-6 7-6-7Z" fill="#211421" stroke="#bc9869"/><path d="M36 39v6m-2-2h4" stroke="#f0c98d" strokeWidth=".75"/>
    <path d="M10 34 36 42 62 34" fill="none" stroke="var(--reveal-ink, #f5c27b)" className="shop-chest-seam" />
    <g className="shop-chest-lid">
      <path d="m12 32 3-11 13-7h17l12 7 3 11-24 7Z" fill="#754952" stroke="#d8b076" strokeWidth="1.6" />
      <path d="m14 31 22 6 22-6m-21-15-8 8-4 11m13-19 7 8 3 11" fill="none" stroke="#c79a6b" strokeWidth="1.4" />
      <path d="m36 17 8 5v7l-8 6-8-6v-7Z" fill="#382036" stroke="#dabc75" strokeWidth=".8" />
      <path d="m36 20 4 5-4 6-4-6Z" fill="#f2ce88" stroke="#61425c" />
      <path d="m20 23 6-3m20 0 6 3m-34 5 6 1m24 0 6-1" stroke="#e3ac72" strokeWidth=".8" />
    </g>
  </svg>;
}
