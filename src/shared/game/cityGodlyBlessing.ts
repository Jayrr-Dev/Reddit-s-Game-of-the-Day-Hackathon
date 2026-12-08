// ===================================================================
// CITY GODLY BLESSINGS
// Sam (2026-12-08): now and then one unit in a City or Region Capital
// fight carries a Godly Blessing (the training buff, I / II / III).
// It should be a surprise, so the chance is low. Beating a blessed
// fight pays double Gold and XP, and a Blessing III fight also gives
// a Legendary card or piece of equipment.
// The roll uses the run's reward seed, so two runs on the same post
// meet different blessed units, and the victory re-rolls the same
// answer (no extra state to save or for the server to trust).
// ===================================================================

import { CITY_OBSTACLE_IDS } from '../constants/cityObstacles.ts';
import { GODLY_CITY_CONQUEST_VERSION } from '../constants/godlyCity.ts';
import { CAPITAL_ELITES_CONQUEST_VERSION, CAPITAL_GODLY_CHANCE_PERCENT } from '../constants/capitalElites.ts';
import type { AreaBattle } from './conquestAreas.ts';
import type { GodlyBlessingTier } from './godlyBlessing.ts';
import { stopSeed } from './kingdom.ts';
import { nextInt, pickWeighted, type RngState } from './rng.ts';
import { rewardSeedKey, type RewardSeedRun } from './runRewardSeeds.ts';
import type { HeroId } from './heroes.ts';

// --- SPAWN CONFIG ---
/** How often a city fight has a blessed unit, and how the tier is picked. */
export const GODLY_CITY_SPAWN = {
  /** Percent of City / Capital fights with one blessed unit (Sam: "not too common"). */
  chancePercent: 8,
  /** Relative weights: I is the usual find, III the rare jackpot. */
  tierWeights: { 1: 60, 2: 30, 3: 10 } as Readonly<Record<GodlyBlessingTier, number>>,
} as const;

// --- REWARD TABLE ---
export type GodlyFightReward = {
  /** Gold from the fight is multiplied by this. */
  goldMultiplier: number;
  /** XP from the fight is multiplied by this. */
  xpMultiplier: number;
  /** A Legendary card or equipment piece on top. */
  legendary: boolean;
};

/** One source for what a blessed fight pays (Sam: double Gold and XP; III adds a Legendary). */
export const GODLY_FIGHT_REWARDS: Readonly<Record<GodlyBlessingTier, GodlyFightReward>> = {
  1: { goldMultiplier: 2, xpMultiplier: 2, legendary: false },
  2: { goldMultiplier: 2, xpMultiplier: 2, legendary: false },
  3: { goldMultiplier: 2, xpMultiplier: 2, legendary: true },
};

/** The reward of a fight, or the plain x1 reward when no unit was blessed. */
export const godlyFightReward = (tier: GodlyBlessingTier | undefined): GodlyFightReward =>
  tier ? GODLY_FIGHT_REWARDS[tier] : { goldMultiplier: 1, xpMultiplier: 1, legendary: false };

// --- ROLL ---
export type CityBlessing = { tier: GodlyBlessingTier; /** Index into the first wave's heroIds. */ slot: number };

const TIERS = [1, 2, 3] as const satisfies readonly GodlyBlessingTier[];

/** Rolls whether a fight is blessed, which tier, and which of the open slots (imperative: each roll moves the seed). */
export function rollCityBlessing(seed: RngState, openSlots: readonly number[], chancePercent: number = GODLY_CITY_SPAWN.chancePercent): CityBlessing | undefined {
  if (!openSlots.length) return undefined;
  const [chance, afterChance] = nextInt(seed, 100);
  if (chance >= chancePercent) return undefined;
  const [tier, afterTier] = pickWeighted(afterChance, TIERS.map(item => ({ item, weight: GODLY_CITY_SPAWN.tierWeights[item] })));
  const [slotIndex] = nextInt(afterTier, openSlots.length);
  return { tier, slot: openSlots[slotIndex]! };
}

// --- ELIGIBILITY ---
export type CityFight = {
  run: RewardSeedRun;
  stop: number;
  site: { kind: string; name: string };
  option: number;
  battle: AreaBattle | undefined;
  battleIndex: number;
};

const OBSTACLES: ReadonlySet<string> = new Set(CITY_OBSTACLE_IDS);
const BOSS_FINISHES: ReadonlySet<AreaBattle['finish']> = new Set(['location-boss', 'region-boss', 'secret-boss', 'dragon-boss', 'endless-boss']);

/** First-wave slots that may be blessed: no Walls/Gates, and never the boss itself. */
const openSlotsOf = (battle: AreaBattle): number[] => {
  const first = battle.waves[0];
  if (!first) return [];
  const bossWave = BOSS_FINISHES.has(battle.finish) && battle.waves.length === 1;
  return first.heroIds.flatMap((id: HeroId, index) =>
    OBSTACLES.has(id) || (bossWave && index === 0) ? [] : [index]);
};

/** The blessed unit of a City or Region Capital fight, if this run rolled one. */
export function cityGodlyBlessingOf(fight: CityFight): CityBlessing | undefined {
  if ((fight.run.conquestVersion ?? 0) < GODLY_CITY_CONQUEST_VERSION) return undefined;
  if (fight.site.kind !== 'city' && fight.site.kind !== 'capital') return undefined;
  if (!fight.battle) return undefined;
  const seed = stopSeed(rewardSeedKey(fight.run), 'godly-city:' + fight.site.name + ':' + fight.option + ':' + fight.battleIndex, fight.stop);
  // v159 capitals (Sam): blessed units are more common than in ordinary cities.
  const capital = fight.site.kind === 'capital' && (fight.run.conquestVersion ?? 0) >= CAPITAL_ELITES_CONQUEST_VERSION;
  return rollCityBlessing(seed, openSlotsOf(fight.battle), capital ? CAPITAL_GODLY_CHANCE_PERCENT : GODLY_CITY_SPAWN.chancePercent);
}

/** The lineup blessings for blessLineup: the tier on the blessed slot, 0 elsewhere. */
export const cityBlessingSlots = (blessing: CityBlessing, units: number): (GodlyBlessingTier | 0)[] =>
  Array.from({ length: units }, (_, index) => index === blessing.slot ? blessing.tier : 0);
