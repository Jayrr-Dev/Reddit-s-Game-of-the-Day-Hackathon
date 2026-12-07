// ===================================================================
// EXPAND ON PLAY
// On phones, the first Play tap in the feed opens Reddit's full screen view
// (a user tap is required by Devvit's rules), then continues into the mode
// the player chose once the expanded page has loaded.
// ===================================================================

import type { MouseEvent } from 'react';
import { requestExpandedMode } from '@devvit/web/client';
import { redditViewMode } from './mapExpansion';
import { PLAY_INTENT_KEY, decodePlayIntent, encodePlayIntent, type PlayIntent } from './playLaunchIntent';

// --- DETECTION ---
/** Phones and tablets report a coarse pointer; desktops keep playing inline. */
const isTouchDevice = () => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

// --- ACTIONS ---
/**
 * Opens expanded mode for a Play tap when inline on a touch device.
 * Returns true when it did, so the caller skips starting the mode inline.
 * Must run synchronously inside the click handler.
 */
export function expandForPlay(event: MouseEvent, intent: PlayIntent): boolean {
  if (redditViewMode() !== 'inline' || !isTouchDevice()) return false;
  try {
    localStorage.setItem(PLAY_INTENT_KEY, encodePlayIntent(intent, Date.now()));
    void requestExpandedMode(event.nativeEvent, 'default');
    return true;
  } catch {
    localStorage.removeItem(PLAY_INTENT_KEY);
    return false;
  }
}

/** Reads and clears the pending Play tap, only inside the expanded view. */
export function takePlayIntent(): PlayIntent | undefined {
  if (redditViewMode() !== 'expanded') return undefined;
  try {
    const intent = decodePlayIntent(localStorage.getItem(PLAY_INTENT_KEY), Date.now());
    localStorage.removeItem(PLAY_INTENT_KEY);
    return intent;
  } catch { return undefined; }
}
