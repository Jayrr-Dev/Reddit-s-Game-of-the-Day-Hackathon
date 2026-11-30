// ===================================================================
// STATUS VALUES
// What a stack of each damaging status is worth over its whole life,
// in damage points. Each one replays the real rule from combatant.ts
// or rules.ts, so a rules change moves the prices with it.
// ===================================================================

import {
  afterActionLeft,
  hexAfterBurn,
  poisonAfterTick,
} from '../game/combatant.ts';
import {
  BLEED_BITE_FACTOR,
  FROST_DAMAGE_PER_STACK,
  SHOCK_BURST_FACTOR,
  HEX_BURST_FACTOR,
  TIERED_CUT_BY_TIER,
  WEAKEN_DAMAGE_FACTOR,
} from '../game/rules.ts';
import type { CostCurveConfig } from './costCurveConfig.ts';

// --- HELPERS ---
/** Share of value left after `turns` turns of delay. */
const delayed = (config: CostCurveConfig, turns: number): number =>
  config.battle.delayKeptPerTurn ** turns;

// --- DAMAGE OVER TIME ---
/** Value the original stacks as later triggers consume them, not future cards' stacks. */
export const hexValue = (config: CostCurveConfig, stacks: number): number => {
  const { hexCardsPerTurn, afflictionTurnsLeft } = config.battle;
  let hex = stacks;
  let total = 0;
  for (let turn = 0; turn < afflictionTurnsLeft && hex > 0; turn += 1) {
    for (let action = turn === 0 ? 1 : 0; action < hexCardsPerTurn && hex > 0; action += 1) {
      total += hex * HEX_BURST_FACTOR * delayed(config, turn);
      hex = hexAfterBurn(hex);
    }
  }
  return total * config.battle.hexLandsLate;
};

/**
 * Hex laid on a unit that already has `primed` Hex: applyHex bursts the
 * new total at once (2x, then halves). The price is what changes: the
 * burst now plus the halved leftover, minus what the old stacks would
 * have dealt to later triggers anyway.
 */
export const hexOnPrimedValue = (config: CostCurveConfig, primed: number, added: number): number => {
  const total = primed + added;
  return total * HEX_BURST_FACTOR + hexValue(config, Math.floor(total / 2)) - hexValue(config, primed);
};

/**
 * An extra Hex trigger with no new stacks (Disrupt, forced movement):
 * the burst comes now instead of waiting for a later Hex card.
 */
export const hexTriggerValue = (config: CostCurveConfig, primed: number): number =>
  hexOnPrimedValue(config, primed, 0);

/** Stack value across action ticks, halving after each tick. */
export const halvingValue = (stacks: number): number => {
  let total = 0;
  for (let burn = stacks; burn > 0; burn = afterActionLeft(burn)) {
    total += burn;
  }
  return total;
};

/** Legacy threat proxy for enemy Frost on the player. */
export const frostValue = (stacks: number): number => stacks * (stacks + 1) / 2;

/** Value only damage a typical enemy can actually lose over the benchmark horizon.
 * Shatter is a separate follow-up that consumes these stacks, not automatic damage. */
export const frostPreventionValue = (config: CostCurveConfig, stacks: number): number => {
  let total = 0;
  for (let action = 0; action < config.battle.afflictionTurnsLeft && action < stacks; action += 1) {
    total += Math.min(config.battle.heroHitDamage, (stacks - action) * FROST_DAMAGE_PER_STACK) * delayed(config, action);
  }
  return total;
};

/** Burn values its immediate damage separately from the full stacks it leaves. */
export const burnValue = (stacks: number): number => stacks + halvingValue(stacks);

/** Price Poison within the same finite fight window used for other afflictions. */
export const poisonValue = (
  config: CostCurveConfig,
  stacks: number
): number => {
  let total = 0;
  let poison = stacks;
  for (let turn = 0; turn < config.battle.afflictionTurnsLeft && poison > 0; turn += 1) {
    total += poison * delayed(config, turn);
    poison = poisonAfterTick(poison);
  }
  return total;
};

/** Bleed N: each later physical attack bites ⅓ (rounded up), then -1. */
export const bleedValue = (config: CostCurveConfig, stacks: number): number => {
  let total = 0;
  let bleed = stacks;
  for (let attack = 0; attack < config.battle.laterAttacksForBleed; attack += 1) {
    if (bleed <= 0) break;
    total += Math.ceil(bleed * BLEED_BITE_FACTOR);
    bleed -= 1;
  }
  return total;
};

/** Shock N: bursts for N × SHOCK_BURST_FACTOR when it goes off. */
export const shockValue = (config: CostCurveConfig, stacks: number): number =>
  stacks * SHOCK_BURST_FACTOR * config.battle.shockBurstChance;

// --- DAMAGE PREVENTED ---
/** Weaken N: the hero deals 25% less for N turns. */
export const weakenValue = (config: CostCurveConfig, turns: number): number =>
  turns * (1 - WEAKEN_DAMAGE_FACTOR) * config.battle.heroHitDamage;

/** Enfeeble ×times: a tier each (25% / 50% / 75% cut) for two hero turns. */
export const enfeebleValue = (
  config: CostCurveConfig,
  times: number,
  turns: number
): number => {
  const tier = Math.min(times, TIERED_CUT_BY_TIER.length - 1);
  return (TIERED_CUT_BY_TIER[tier] ?? 0) * config.battle.heroHitDamage * turns;
};
