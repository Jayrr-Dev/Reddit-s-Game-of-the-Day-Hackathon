import { useEffect, useState } from 'react';

/** A read-only composition guide for lining up screenshots. */
export function CompositionGrid() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || !event.altKey ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.key.toLowerCase() !== 'g') return;
      if (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.closest('input, textarea, select, [role="textbox"]'))) return;
      event.preventDefault();
      setVisible(current => !current);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!visible) return null;
  const lines = 'M100 0V300 M200 0V300 M0 100H300 M0 200H300';
  return (
    <svg aria-hidden="true" focusable="false" data-composition-grid="" viewBox="0 0 300 300"
      preserveAspectRatio="none"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2147483647 }}>
      <path d={lines} fill="none" stroke="rgba(0,0,0,.7)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      <path d={lines} fill="none" stroke="rgba(255,255,255,.72)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
