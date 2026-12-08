// ===================================================================
// GAIN CIRCLE
// Which of your gains open a magic circle on your screen (see
// PovGainCircle): healing and magic buffs use circles; physical buffs
// use colored streaks instead. Each magical buff has its own seed. The colour and
// the icon in the middle come from POP_LOOK, the one table every pop
// already reads. Pure: no DOM.
// ===================================================================

import type { MagicCircleComplexity } from '../../shared/fx/magicCircle';
import type { Hit, PopKind } from '../hooks/useHitPops';
import type { StatusId } from '../../shared/game/types';

// --- CONSTANTS ---
/** Decide how each visible buff reads: magic circle, or physical streaks. */
const GAIN_STYLES = {
  momentum: 'green',
  protection: 'magic',
  wrath: 'red',
  might: 'red',
  surge: 'magic',
  hone: 'red',
  reinforce: 'green',
  fortify: 'green',
  brace: 'green',
  sharpshooter: 'red',
  berserker: 'red',
  bane: 'magic',
  instinct: 'green',
  reflex: 'green',
  armor: 'green',
  invincible: 'green',
} as const satisfies Partial<Record<StatusId & PopKind, 'magic' | 'red' | 'green'>>;

export const VILLAIN_GAINS = Object.keys(GAIN_STYLES) as (keyof typeof GAIN_STYLES)[];
export type PhysicalGainTone = 'red' | 'green' | 'white';
/** A fixed seed keeps the simpler heal seal consistent between casts. */
const HEAL_SEED = 7;

/** HEAL TIERS: heal size as a multiple of the typical hit. At 1.5x the seal grows; at 3x it is the top tier. */
const HEAL_TIER_RATIOS = [1.5, 3] as const;
/** Heal tiers grow in detail without using the dense, screen-filling sigil. */
const HEAL_TIER_COMPLEXITY = ['small', 'small', 'large'] as const satisfies readonly MagicCircleComplexity[];

// --- TYPES ---
/** 0 = everyday heal, 1 = big heal, 2 = top tier (biggest circle, particles). */
export type HealTier = 0 | 1 | 2;
export type GainCircle = { complexity: MagicCircleComplexity; seed: number; healTier?: HealTier; maxLayers?: number };

// --- HELPERS ---
/** A stable whole number from a name (FNV-1a), so each buff keeps its own runes. */
const seedOf = (name: string): number => {
  let hash = 0x811c9dc5;
  for (const char of name) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash;
};

const gainStyleOf = (kind: PopKind) =>
  Object.hasOwn(GAIN_STYLES, kind) ? GAIN_STYLES[kind as keyof typeof GAIN_STYLES] : undefined;

export const physicalGainOf = (pop: Pick<Hit, 'kind' | 'isQuiet'>): PhysicalGainTone | undefined => {
  if (pop.kind === 'cleanse') return 'white';
  if (pop.isQuiet) return;
  const style = gainStyleOf(pop.kind);
  return style === 'red' || style === 'green' ? style : undefined;
};

/** How big a heal is, read from its amount against the typical hit (so it scales with the game's numbers). */
export const healTierOf = (amount: number, typical: number): HealTier => {
  const ratio = amount / Math.max(1, typical);
  return ratio >= HEAL_TIER_RATIOS[1] ? 2 : ratio >= HEAL_TIER_RATIOS[0] ? 1 : 0;
};

// --- ENTRY POINT ---
/** The circle a pop opens on your screen, or undefined for hits, Guard, debuffs and quiet pops. */
export const gainCircleOf = (pop: Pick<Hit, 'kind' | 'isQuiet' | 'amount'> & { typical?: number }): GainCircle | undefined => {
  if (pop.isQuiet) return undefined;
  if (pop.kind === 'heal') {
    // A 0 heal (already at full HP) opens no seal.
    if (pop.amount <= 0) return undefined;
    const healTier = healTierOf(pop.amount, pop.typical ?? pop.amount);
    return { complexity: HEAL_TIER_COMPLEXITY[healTier], seed: HEAL_SEED, healTier, ...(healTier === 0 && { maxLayers: 2 }) };
  }
  return gainStyleOf(pop.kind) === 'magic' ? { complexity: 'large', seed: seedOf(pop.kind) } : undefined;
};
