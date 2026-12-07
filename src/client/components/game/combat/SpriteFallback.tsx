// ===================================================================
// SPRITE FALLBACK
// Keeps every unit visible when its art fails to load. A drawn sprite
// may paint from an <img> or from a CSS background atlas; either way, if
// one of its files cannot be fetched the unit swaps to its drawn
// template figure instead of turning invisible or showing the browser's
// broken-image icon. The unit's hit box never changes.
// ===================================================================

import { useEffect, useRef, useState, type ReactNode } from 'react';

// --- URL COLLECTION ---
const CSS_URL = /url\(["']?([^"')]+)["']?\)/g;

/** Every raster file the sprite paints with: <img> sources and CSS background images. */
function spriteImageUrls(root: HTMLElement): string[] {
  const urls = new Set<string>();
  for (const element of [root, ...root.querySelectorAll('*')]) {
    // Vector figures draw no files; skip their many paths.
    if (!(element instanceof HTMLElement)) continue;
    if (element instanceof HTMLImageElement && element.src) urls.add(element.src);
    for (const match of getComputedStyle(element).backgroundImage.matchAll(CSS_URL)) {
      const url = match[1];
      if (url && !url.startsWith('data:')) urls.add(url);
    }
  }
  return [...urls];
}

// --- COMPONENT ---
/** Renders `children`, or `fallback` once any image the sprite uses fails to load. */
export function SpriteFallback({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState(false);
  // PROBE: check each file once on mount; cached files answer at once.
  useEffect(() => {
    const element = root.current;
    if (!element || broken) return;
    let live = true;
    for (const url of spriteImageUrls(element)) {
      const probe = new Image();
      probe.onerror = () => { if (live) setBroken(true); };
      probe.src = url;
    }
    return () => { live = false; };
  }, [broken]);
  if (broken) return <>{fallback}</>;
  return <div ref={root} className="contents" data-sprite-guard="" onErrorCapture={() => setBroken(true)}>{children}</div>;
}
