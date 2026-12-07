// ===================================================================
// FULL SCREEN BUTTON
// Shared control for the title menu and Settings: Reddit's expanded mode inside
// a post, the browser's Fullscreen API everywhere else (local play).
// ===================================================================

import { useEffect, useState, type MouseEvent } from 'react';
import { exitExpandedMode, requestExpandedMode, showToast } from '@devvit/web/client';
import { redditViewMode, useMapExpansionScope, writeMapHandoff, type MapHandoff } from '../../lib/mapExpansion';
import { Button } from '../ui/Button';

// --- HELPERS ---
/** True when the page is full screen by either route. */
const isFullScreenNow = (): boolean =>
  redditViewMode() === 'expanded' || document.fullscreenElement !== null;

/** Switches modes; Reddit needs the click's native event to open expanded mode. */
async function toggleFullScreen(event: MouseEvent, isFull: boolean, rememberMap?: () => void): Promise<void> {
  const insideReddit = redditViewMode() !== undefined;
  if (insideReddit) {
    if (isFull) await exitExpandedMode(event.nativeEvent);
    else {
      rememberMap?.();
      await requestExpandedMode(event.nativeEvent, 'default');
    }
    return;
  }
  if (isFull) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

// --- COMPONENT ---
/** Full Screen / Exit Full Screen, kept in sync with resizes and Esc. */
export function FullScreenButton({ iconOnly = false, mapView }: { iconOnly?: boolean; mapView?: MapHandoff | undefined } = {}) {
  const mapScope = useMapExpansionScope();
  const [isFull, setIsFull] = useState(isFullScreenNow);
  useEffect(() => {
    const refresh = () => setIsFull(isFullScreenNow());
    document.addEventListener('fullscreenchange', refresh);
    window.addEventListener('resize', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('fullscreenchange', refresh);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const onClick = (event: MouseEvent) => {
    const rememberMap = mapScope && mapView ? () => writeMapHandoff(mapScope, mapView) : undefined;
    toggleFullScreen(event, isFull, rememberMap)
      .then(() => setIsFull(!isFull))
      .catch(() => { try { showToast('Could not switch screen modes.'); } catch { /* no Reddit toast in local play */ } });
  };
  const label = isFull ? 'Exit Full Screen' : 'Full Screen';
  if (!iconOnly) return <Button variant="menu" onClick={onClick}>{label}</Button>;
  return <button type="button" className="home-utility-icon" aria-label={label} title={label} onClick={onClick}>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={isFull ? 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5' : 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5'} />
    </svg>
  </button>;
}
