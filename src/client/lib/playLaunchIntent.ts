// ===================================================================
// PLAY LAUNCH INTENT
// Reddit only opens expanded (full screen) mode from a user tap, and the
// expanded view is a fresh page load. So a phone's Play tap saves which mode
// it meant, opens expanded mode, and the new page picks the intent back up.
// Pure helpers live here so they can be unit tested without the Devvit SDK.
// ===================================================================

// --- TYPES & CONSTANTS ---
export type PlayIntent = 'story' | 'daily';
export const PLAY_INTENT_KEY = 'villain-arc:play-intent';
/** Long enough for Reddit to open the expanded view, short enough to never replay a stale tap. */
export const PLAY_INTENT_TTL_MS = 30_000;

// --- ENCODE / DECODE ---
/** Serializes an intent with its expiry time. */
export const encodePlayIntent = (intent: PlayIntent, now: number): string =>
  JSON.stringify({ intent, expires: now + PLAY_INTENT_TTL_MS });

/** Reads a stored intent, ignoring anything malformed or expired. */
export function decodePlayIntent(raw: string | null, now: number): PlayIntent | undefined {
  if (!raw) return undefined;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return undefined;
    const { intent, expires } = value as { intent?: unknown; expires?: unknown };
    const isLive = typeof expires === 'number' && expires >= now;
    return isLive && (intent === 'story' || intent === 'daily') ? intent : undefined;
  } catch { return undefined; }
}
