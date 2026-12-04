// ARCANE CHARGE: Magic marks its target so later Magic hits land harder.
// Bigger spells (more Energy, longer Wait) add more Charge than cheap multi-hits.
import type { CardDef, CardType, HeroUnit } from './types.ts';
import { taxiarchMagicFactor } from './mikhaelCampaign.ts';

// --- TUNING ---
/** Extra Magic damage taken per Arcane Charge stack. */
export const ARCANE_CHARGE_PERCENT = 20;

// --- RULES ---
/** Charge one landed Magic card adds to each target: its Energy cost plus its Wait turns. */
export const arcaneChargeOf = (card: CardDef): number =>
  card.type === 'magic' ? Math.max(0, card.cost) + (card.waitTurns ?? 0) : 0;

/** Every target-side multiplier on Magic damage: Arcane Charge times the campaign halo. */
export const magicTakenFactor = (unit: HeroUnit, type: CardType): number =>
  (type === 'magic' ? 1 + (unit.statuses.arcane ?? 0) * ARCANE_CHARGE_PERCENT / 100 : 1) * taxiarchMagicFactor(unit, type);
