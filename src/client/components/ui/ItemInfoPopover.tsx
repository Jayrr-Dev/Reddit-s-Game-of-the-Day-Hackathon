import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { FantasyOrnament } from './FantasyOrnament';
import './fantasyFrame.css';
import './itemInfoPopover.css';

/** Nearby item details, with native light-dismiss and Escape. */
export function ItemInfoPopover({ anchor, title, children, onDismiss, preferAbove = false }: {
  anchor: HTMLElement; title: string; children: ReactNode; onDismiss: () => void; preferAbove?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    node.showPopover();
    const place = () => {
      const spot = anchor.getBoundingClientRect();
      const bounds = anchor.closest('dialog')?.getBoundingClientRect();
      const left = Math.max(8, (bounds?.left ?? 0) + 8);
      const right = Math.min(window.innerWidth - 8, (bounds?.right ?? window.innerWidth) - 8);
      const top = Math.max(8, (bounds?.top ?? 0) + 8);
      const bottom = Math.min(window.innerHeight - 8, (bounds?.bottom ?? window.innerHeight) - 8);
      node.style.width = Math.min(280, Math.max(0, right - left)) + 'px';
      node.style.maxHeight = Math.max(0, bottom - top) + 'px';
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      const below = spot.bottom + 8;
      const above = spot.top - height - 8;
      node.style.left = Math.max(left, Math.min(right - width, spot.right - width / 2)) + 'px';
      const fitsAbove = above >= top;
      const fitsBelow = below + height <= bottom;
      const useAbove = fitsAbove && (preferAbove || !fitsBelow);
      node.style.top = Math.max(top, Math.min(bottom - height, useAbove ? above : below)) + 'px';
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      if (node.matches(':popover-open')) node.hidePopover();
    };
  }, [anchor, preferAbove]);
  useEffect(() => {
    const node = panel.current;
    const close = (event: Event) => {
      if ((event as ToggleEvent).newState === 'closed') onDismiss();
    };
    node?.addEventListener('toggle', close);
    return () => node?.removeEventListener('toggle', close);
  }, [onDismiss]);
  return <div ref={panel} className="item-info-popover fantasy-float" popover="auto" role="dialog" aria-label={title}>
    <FantasyOrnament />
    {children}
  </div>;
}
