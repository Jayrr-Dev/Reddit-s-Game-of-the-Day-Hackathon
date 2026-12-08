// ===================================================================
// GODLY BLESSING
// A visible power-up for enemy units (Sam, 2026-12-07). Three tiers
// lift a unit's HP and damage through its existing might, so combat
// rules stay unchanged; the client shows the tier as a status chip,
// a golden aura, a gold tint and a larger sprite. Training-only for
// now: the Godly Blessing Test scenario applies it.
// ===================================================================

import type { HeroEffect, HeroMove, HeroUnit, PassiveId } from './types.ts';
import { getCatalogHero } from './heroes.ts';
import { nextFloat, pickOne, type RngState } from './rng.ts';

// --- TYPES ---
export type GodlyBlessingTier = 1 | 2 | 3;

/** One tier's rules and look, in one place for engine and client. */
export type GodlyBlessingLook = {
  /** Roman numeral shown on the chip. */
  numeral: string;
  /** Added to HP and damage: 0.25 = +25%. */
  bonus: number;
  /** Sprite scale: 1.07 = 7% bigger. */
  spriteScale: number;
  /** Chip fill: white, blue, gold. */
  color: string;
  /** Odds of a bonus (boss passive or move boost); III always gets one. */
  bonusChance: number;
};

// --- CONSTANTS ---
export const GODLY_BLESSING: Readonly<Record<GodlyBlessingTier, GodlyBlessingLook>> = {
  // Sam (2026-12-07): I and II have a chance at the bonus; III always has it.
  1: { numeral: 'I', bonus: 0.25, spriteScale: 1.07, color: '#f6f3ea', bonusChance: 0.25 },
  2: { numeral: 'II', bonus: 0.5, spriteScale: 1.14, color: '#6fb6ff', bonusChance: 0.5 },
  3: { numeral: 'III', bonus: 1, spriteScale: 1.3, color: '#ffc531', bonusChance: 1 },
};

/**
 * Boss passives a blessed unit may roll (Sam: "a random boss
 * passive"): Yulael's Vigor, Kemor's Hell's Domain, Mikhael's Divine
 * Intervention, the Winterfall Stag's Iron Might and Heavy 2. Each works
 * on any unit through HeroUnit.godlyPassive.
 */
export const GODLY_BOSS_PASSIVES = ['vigor', 'hellsDomain', 'divineIntervention', 'ironMight', 'heavy2'] as const satisfies readonly PassiveId[];
export type GodlyBossPassive = typeof GODLY_BOSS_PASSIVES[number];

/**
 * Move boosts (Sam: "Knockback +1, or Pin +1"): +1 to every effect of
 * that kind in the unit's moves. Only rolled by units whose kit has it.
 */
export const GODLY_MOVE_BOOSTS = {
  knockbackPlus: { label: 'Knockback +1', effect: 'knockBack' },
  pinPlus: { label: 'Pin +1', effect: 'pin' },
} as const satisfies Record<string, { label: string; effect: HeroEffect['kind'] }>;
export type GodlyMoveBoost = keyof typeof GODLY_MOVE_BOOSTS;

/** What a blessed unit rolled: a boss passive or a move boost. */
export type GodlyBonus = GodlyBossPassive | GodlyMoveBoost;

const isMoveBoost = (bonus: GodlyBonus): bonus is GodlyMoveBoost => bonus in GODLY_MOVE_BOOSTS;

/** The bonus's chip text, e.g. "Knockback +1" or "Hell's Domain" (via its passive label). */
export const godlyMoveBoostLabel = (bonus: GodlyBonus): string | undefined =>
  isMoveBoost(bonus) ? GODLY_MOVE_BOOSTS[bonus].label : undefined;

/** The bonus as a boss passive, for passivesOf (move boosts are not passives). */
export const godlyBossPassiveOf = (bonus: GodlyBonus | undefined): GodlyBossPassive | undefined =>
  bonus && !isMoveBoost(bonus) ? bonus : undefined;

/** Every bonus this hero can use: all boss passives, plus boosts its kit has. */
export const godlyBonusPool = (moves: readonly HeroMove[]): GodlyBonus[] => {
  const kinds = new Set(moves.flatMap(move => move.effects.map(effect => effect.kind)));
  const boosts = (Object.keys(GODLY_MOVE_BOOSTS) as GodlyMoveBoost[]).filter(boost => kinds.has(GODLY_MOVE_BOOSTS[boost].effect));
  return [...GODLY_BOSS_PASSIVES, ...boosts];
};

/** Applies a move boost to a unit's moves (+1 Knockback lines or Pin turns). */
export const boostGodlyMoves = <M extends HeroMove>(moves: readonly M[], bonus: GodlyBonus | undefined): readonly M[] => {
  if (!bonus || !isMoveBoost(bonus)) return moves;
  const kind = GODLY_MOVE_BOOSTS[bonus].effect;
  return moves.map(move => ({ ...move, effects: move.effects.map(effect =>
    effect.kind === kind && effect.kind === 'knockBack' ? { ...effect, lines: effect.lines + 1 }
      : effect.kind === kind && effect.kind === 'pin' ? { ...effect, amount: effect.amount + 1 } : effect) }));
};

// --- STACK SCALING ---
/** Affliction effects whose stacks grow with the blessing tier. */
const GODLY_STACK_KINDS: ReadonlySet<string> = new Set(['hex', 'poison', 'burn', 'frost', 'shock', 'bleed', 'weaken']);

/** Stacks scaled by the tier's bonus, rounded up so even 1 stack grows. */
const blessedStacks = (amount: number, tier: GodlyBlessingTier): number =>
  Math.ceil(amount * (1 + GODLY_BLESSING[tier].bonus));

/**
 * Raises the affliction stacks a blessed unit applies (Sam: stacks scale like
 * HP and damage): move effects like Burn 2 and each attack's per-hit procs.
 * Fixed procs stay fixed. Unblessed units keep their kit untouched.
 */
export const blessGodlyStacks = <M extends HeroMove>(moves: readonly M[], tier: GodlyBlessingTier | undefined): readonly M[] => {
  if (!tier) return moves;
  return moves.map(move => ({ ...move, effects: move.effects.map(effect => {
    if (effect.kind === 'attack' && effect.perHit) {
      return { ...effect, perHit: effect.perHit.map(proc => proc.fixed ? proc : { ...proc, amount: blessedStacks(proc.amount, tier) }) };
    }
    return GODLY_STACK_KINDS.has(effect.kind) && 'amount' in effect && typeof effect.amount === 'number'
      ? { ...effect, amount: blessedStacks(effect.amount, tier) } : effect;
  }) }));
};

// --- FLAVOUR ---
/** Gold flavour line per tier (Sam, 2026-12-08): shown under the chip's rules. */
export const GODLY_BLESSING_FLAVOR: Readonly<Record<GodlyBlessingTier, string>> = {
  1: 'A faint halo settles on its shoulders. Heaven has noticed it.',
  2: 'Holy fire rings its brow. Heaven has named it a champion.',
  3: 'Gold light pours from every wound. Heaven itself fights at its side.',
};

// --- HELPERS ---
/** The chip title, e.g. "Godly Blessing II". */
export const godlyBlessingTitle = (tier: GodlyBlessingTier): string =>
  'Godly Blessing ' + GODLY_BLESSING[tier].numeral;

/**
 * Blesses one unit: might (damage, Guard, healing) and max HP grow by the
 * tier's bonus. HP keeps the same fraction, so a fresh unit stays full.
 * A rolled bonus (a boss passive or a move boost) rides along.
 */
export function blessHero<T extends HeroUnit>(unit: T, tier: GodlyBlessingTier, passive?: GodlyBonus): T {
  const factor = 1 + GODLY_BLESSING[tier].bonus;
  const maxHp = Math.round(unit.maxHp * factor);
  const hp = Math.round(unit.hp * factor);
  return { ...unit, might: unit.might * factor, maxHp, hp, godlyBlessing: tier,
    ...(passive && { godlyPassive: passive }) };
}

/**
 * Blesses heroes by their lineup slot: blessings[i] belongs to the hero
 * spawned i-th (uid i + 1). 0 or a missing slot leaves the hero as is.
 * Each blessed unit rolls its bonus chance, then the bonus, from the seed (imperative:
 * every roll moves the seed on for the next).
 */
export function blessLineup<T extends HeroUnit>(heroes: readonly T[], blessings: readonly (GodlyBlessingTier | 0)[], seed: RngState): T[] {
  let rng = seed;
  return heroes.map(unit => {
    const tier = blessings[unit.uid - 1];
    if (!tier) return unit;
    const [roll, afterRoll] = nextFloat(rng);
    rng = afterRoll;
    if (roll >= GODLY_BLESSING[tier].bonusChance) return blessHero(unit, tier);
    const [passive, next] = pickOne(rng, godlyBonusPool(getCatalogHero(unit.heroId).moves));
    rng = next;
    return blessHero(unit, tier, passive);
  });
}
