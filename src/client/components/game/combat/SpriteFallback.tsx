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
// Visible Training cards can show the same unit many times. Share an
// in-flight decode so the first row doesn't ask for the same art repeatedly.
const pendingDecodes = new Map<string, Promise<void>>();

function decodeSprite(url: string) {
  const pending = pendingDecodes.get(url);
  if (pending) return pending;
  const probe = new Image();
  probe.src = url;
  const result = probe.decode().finally(() => pendingDecodes.delete(url));
  pendingDecodes.set(url, result);
  return result;
}

/** Preserve the combat fallback and optionally hold a static Training placeholder. */
export function SpriteFallback({ children, fallback, placeholder }: {
  children: ReactNode; fallback: ReactNode; placeholder?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState(false);
  const [ready, setReady] = useState(false);
  const trackPending = placeholder !== undefined;
  // PROBE: check each file once on mount; cached files answer at once.
  useEffect(() => {
    const element = root.current;
    if (!element || broken) return;
    let live = true;
    const urls = spriteImageUrls(element);
    if (trackPending) {
      void Promise.all(urls.map(decodeSprite)).then(
        () => { if (live) setReady(true); },
        () => { if (live) setBroken(true); },
      );
      return () => { live = false; };
    }
    for (const url of urls) {
      const probe = new Image();
      probe.onerror = () => { if (live) setBroken(true); };
      probe.src = url;
    }
    return () => { live = false; };
  }, [broken, trackPending]);
  if (broken) return <>{placeholder ?? fallback}</>;
  return <>
    {trackPending && !ready && placeholder}
    <div ref={root} className="contents" data-sprite-guard="" style={trackPending && !ready ? { visibility: 'hidden' } : undefined}
      onErrorCapture={() => setBroken(true)}>{children}</div>
  </>;
}
