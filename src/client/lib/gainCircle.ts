// ===================================================================
// GAIN CIRCLE
// Which of your gains open a magic circle on your screen (see
// PovGainCircle): a heal draws a dense circle, and each buff draws a
// circle of its own (its runes and star come from a seed taken from
// the buff's name, so Might always looks like Might). The colour and
// the icon in the middle come from POP_LOOK, the one table every pop
// already reads. Pure: no DOM.
// ===================================================================

import type { MagicCircleComplexity } from '../../shared/fx/magicCircle';
import type { Hit, PopKind } from '../hooks/useHitPops';
import type { StatusId } from '../../shared/game/types';

// --- CONSTANTS ---
/** Fight-long statuses the villain can gain from cards; each pops "+N". */
export const VILLAIN_GAINS: readonly (StatusId & PopKind)[] = [
  'momentum',
  'protection',
  'wrath',
  'might',
  'surge',
  'hone',
  'reinforce',
  'brace',
  'sharpshooter',
  'berserker',
  'bane',
  'instinct',
  'armor',
];
/** The heal circle's fixed seed (any number; this one draws a seven-point star). */
const HEAL_SEED = 7;

// --- TYPES ---
export type GainCircle = { complexity: MagicCircleComplexity; seed: number };

// --- HELPERS ---
/** A stable whole number from a name (FNV-1a), so each buff keeps its own runes. */
const seedOf = (name: string): number => {
  let hash = 0x811c9dc5;
  for (const char of name) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash;
};

const isVillainGain = (kind: PopKind): kind is (typeof VILLAIN_GAINS)[number] =>
  VILLAIN_GAINS.some(gain => gain === kind);

// --- ENTRY POINT ---
/** The circle a pop opens on your screen, or undefined for hits, Guard, debuffs and quiet pops. */
export const gainCircleOf = (pop: Pick<Hit, 'kind' | 'isQuiet'>): GainCircle | undefined => {
  if (pop.isQuiet) return undefined;
  if (pop.kind === 'heal') return { complexity: 'complex', seed: HEAL_SEED };
  return isVillainGain(pop.kind) ? { complexity: 'large', seed: seedOf(pop.kind) } : undefined;
};
