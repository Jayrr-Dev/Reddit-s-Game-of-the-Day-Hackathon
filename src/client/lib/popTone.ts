// ===================================================================
// POP TONE
// The colours a damage number takes over its card type's own: a Shock
// burst's lightning yellow, or a ticking status's colour (Burn orange,
// Poison green, Hex purple) or Bleed's red bite.
// ===================================================================

import type { PlayerHitPop, TickKind } from '../hooks/useHitPops';

// --- CONSTANTS ---
export type AfflictionDamageKind = TickKind | 'shock' | 'bleed' | 'frost';

/** Identify damage actually caused by an Affliction, not by a card's element. */
export function afflictionDamageKind(hit: Pick<PlayerHitPop, 'kind' | 'tick'>): AfflictionDamageKind | undefined {
  switch (hit.kind) {
    case 'shockBurst': return 'shock';
    case 'bleedBite': return 'bleed';
    case 'frostShatter': return 'frost';
    case 'hit': return hit.tick;
    default: return undefined;
  }
}

/** A Shock burst's number: lightning yellow. */
const SHOCK_TONE = 'var(--color-shock)';
/** A Bleed bite's number: blood red. */
const BLEED_TONE = 'var(--color-bleed)';
/** Each ticking status's damage pops in that status's own colour. */
const TICK_TONES: Record<TickKind, string> = {
  burn: 'var(--color-burn)',
  poison: 'var(--color-poison)',
  hex: 'var(--color-hex)',
};

/**
 * The colour a pop's number takes over its card type's: a Shock burst's
 * yellow or a ticking status's own. Undefined keeps the usual tone.
 */
export const specialToneOf = (
  hit: Pick<PlayerHitPop, 'kind' | 'tick'>
): string | undefined =>
  hit.kind === 'frostShatter'
    ? 'var(--color-frost)'
    : hit.kind === 'shockBurst'
    ? SHOCK_TONE
    : hit.kind === 'bleedBite'
      ? BLEED_TONE
      : hit.tick
        ? TICK_TONES[hit.tick]
        : undefined;
