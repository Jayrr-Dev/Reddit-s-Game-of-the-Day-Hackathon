// LIGHT PILLAR
// Which Magic spells call down a pillar of light, and how.
import type { CardDef } from '../../shared/game/types';

/** Magic spells at or above this Energy cost get the light pillar. */
export const LIGHT_PILLAR_MIN_COST = 3;

/** One pillar per target in turn, or one board-wide laser for an AoE spell. */
export type LightPillarMode = 'single' | 'area';

/** The pillar a card calls down, if any: a 3+ cost Magic card that deals damage. */
export const lightPillarModeOf = (card: Pick<CardDef, 'type' | 'cost' | 'effects'>): LightPillarMode | undefined => {
  if (card.type !== 'magic' || card.cost < LIGHT_PILLAR_MIN_COST) return undefined;
  const damage = card.effects.find(effect => effect.kind === 'damage');
  if (!damage) return undefined;
  return damage.target === 'all' ? 'area' : 'single';
};

// --- TIMING ---
/** Circle opens, pillar strikes, everything fades (matches --pillar-ms in light-pillar.css). */
export const PILLAR_MS = 2000;
/** When the laser hits the ground: 42% into the pillar (light-pillar-beam keyframes). */
export const PILLAR_STRIKE_MS = 840;
/** Gap between targets so a multi-target spell lands one by one. */
export const PILLAR_STAGGER_MS = 420;
/** Each Channel turn stretches the whole pillar this much longer. */
const SLOWER_PER_HEAT = .3;

/** How much slower a pillar plays for a Channel spell that charged `heat` turns. */
export const pillarPaceOf = (heat: number | undefined) => 1 + (heat ?? 0) * SLOWER_PER_HEAT;

/** When the nth target's pillar starts (one board-wide laser starts at once). */
export const pillarStartOf = (index: number, mode: LightPillarMode, heat: number | undefined) =>
  mode === 'area' ? 0 : index * PILLAR_STAGGER_MS * pillarPaceOf(heat);

/** When the nth target's laser lands, so its Damage number waits until then. */
export const pillarStrikeOf = (index: number, mode: LightPillarMode, heat: number | undefined) =>
  pillarStartOf(index, mode, heat) + PILLAR_STRIKE_MS * pillarPaceOf(heat);
