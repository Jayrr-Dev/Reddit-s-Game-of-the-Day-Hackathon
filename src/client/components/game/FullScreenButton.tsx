// ===================================================================
// FULL SCREEN BUTTON
// A title-menu slab that toggles full screen: Reddit's expanded mode inside
// a post, the browser's Fullscreen API everywhere else (local play).
// ===================================================================

import { useEffect, useState, type MouseEvent } from 'react';
import { exitExpandedMode, requestExpandedMode, showToast } from '@devvit/web/client';
import { redditViewMode } from '../../lib/mapExpansion';
import { Button } from '../ui/Button';

// --- HELPERS ---
/** True when the page is full screen by either route. */
const isFullScreenNow = (): boolean =>
  redditViewMode() === 'expanded' || document.fullscreenElement !== null;

/** Switches modes; Reddit needs the click's native event to open expanded mode. */
async function toggleFullScreen(event: MouseEvent, isFull: boolean): Promise<void> {
  const insideReddit = redditViewMode() !== undefined;
  if (insideReddit) {
    if (isFull) exitExpandedMode(event.nativeEvent);
    else requestExpandedMode(event.nativeEvent, 'default');
    return;
  }
  if (isFull) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

// --- COMPONENT ---
/** Full Screen / Exit Full Screen, kept in sync with resizes and Esc. */
export function FullScreenButton() {
  const [isFull, setIsFull] = useState(isFullScreenNow);
  useEffect(() => {
    const refresh = () => setIsFull(isFullScreenNow());
    document.addEventListener('fullscreenchange', refresh);
    window.addEventListener('resize', refresh);
    return () => {
      document.removeEventListener('fullscreenchange', refresh);
      window.removeEventListener('resize', refresh);
    };
  }, []);
  const onClick = (event: MouseEvent) => {
    toggleFullScreen(event, isFull)
      .then(() => setIsFull(!isFull))
      .catch(() => { try { showToast('Could not switch screen modes.'); } catch { /* no Reddit toast in local play */ } });
  };
  return <Button variant="menu" onClick={onClick}>{isFull ? 'Exit Full Screen' : 'Full Screen'}</Button>;
}
