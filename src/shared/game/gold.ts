import { HEX_BOX, REALM_APPLE, RESPEC_ITEM, SHOP_APPLE, type ItemId } from './items.ts';
import { pandoraTrade, type PandoraRunEffect } from './pandora.ts';
import type { StopKind } from './kingdom.ts';
import { hashSeed, nextInt } from './rng.ts';
import { battleRewardMultiplier, KEEP_FIGHTING_GOLD_RATE } from './battleTiers.ts';
import { XP_PER_VICTORY } from './rules.ts';
import { BATTLE_TRIAL_DROP_BONUS_PERCENT, BATTLE_TRIAL_EQUIPMENT_WEIGHT, type BattleTrial } from '../constants/battleTrials.ts';

export type GoldEncounter = Extract<StopKind, 'horde' | 'elite' | 'champion'>;
/** A side fight and the lane it guarded (two lanes of one area are separate receipts). */
export type TrialVictory = { kind: BattleTrial | 'skirmish'; lane: number };
export type GoldVictory = { stop: number; encounter: GoldEncounter; battle?: number; trial?: TrialVictory; waves?: number; pushes?: number; xp?: number; bossGoldPenalty?: number; artifactGoldPercent?: number; worldCurseGoldPercent?: number };

export const GOLD_RANGES = {
  horde: [10, 20],
  elite: [25, 35],
  champion: [95, 105],
} as const;

// Seeded per attempt and stop. Refreshing, rerolling cards or replaying the run cannot reroll Gold.
export function goldRewardFor(runId: string, stop: number, encounter: GoldEncounter, effect?: PandoraRunEffect, battle?: number, waves?: number, pushes = 0, penaltyPercent = 0, artifactGoldPercent = 0, worldCurseGoldPercent = 0): number {
  const [min, max] = GOLD_RANGES[encounter];
  const [roll] = nextInt(hashSeed(`villain-run:gold:${runId}:${stop}${battle ? ':' + battle : ''}`), max - min + 1);
  const earned = Math.round((min + roll) * battleRewardMultiplier(waves) * (1 + KEEP_FIGHTING_GOLD_RATE * pushes));
  return Math.floor(earned * ((effect === 'half-life-double-gold' ? 2 : 1 + (pandoraTrade(effect).battleGoldPercent ?? 0) / 100) + worldCurseGoldPercent / 100) * (100 - penaltyPercent) / 100 * (1 + artifactGoldPercent / 100));
}

/** One idempotent victory record stores whole Gold and exact binary XP steps. */
const CAMPAIGN_XP_MARKER = 0.75;
const CAMPAIGN_XP_STEPS = 65536;

export function scoreForVictory(gold: number, waves?: number, xp?: number): number {
  if (xp !== undefined) {
    // Keep the existing whole Gold and old tier fractions, with an exact binary slot for campaign XP.
    return -(gold + CAMPAIGN_XP_MARKER + Math.min(xp, CAMPAIGN_XP_STEPS / 4 - 1) / CAMPAIGN_XP_STEPS);
  }
  return -(gold + (battleRewardMultiplier(waves) - 1) / 4);
}

/** Older integer victory scores never carry bonus XP. */
export function bonusXpFromVictoryScore(score: number): number {
  if (score >= 0) return 0;
  const fraction = -score - Math.floor(-score);
  // Lifetime wins already credit the base XP; store only the difference.
  return fraction >= CAMPAIGN_XP_MARKER
    ? (fraction - CAMPAIGN_XP_MARKER) * CAMPAIGN_XP_STEPS - XP_PER_VICTORY
    : fraction * 4 * XP_PER_VICTORY;
}

// ===================================================================
// BATTLE DROPS
// Each Story Horde or Elite victory rolls for one World Item, Slay the
// Spire "pity" style: the chance starts at the base, every win without
// a drop raises it by one step, and a drop resets it. Over a run about
// 15% of these wins drop an item. Champions skip the roll and do not
// count as a miss. Every roll is seeded by run, stop and battle, so
// refreshing or rerolling cards never changes the drop.
// ===================================================================

// --- ODDS ---
/** Chance of a drop on a win right after a drop, in percent. */
export const BATTLE_DROP_BASE_PERCENT = 10;
/** Added for each Horde or Elite win in a row without a drop. 1.15 makes the long-run average about 15%. */
export const BATTLE_DROP_STEP_PERCENT = 1.15;
/** A drop that is a piece of jewelry for the collection, not a bag item. */
export const BATTLE_JEWELRY = 'equipment';
/** One battle drop: a bag item or a piece of jewelry. */
export type BattleDrop = ItemId | typeof BATTLE_JEWELRY;
/** Which item a drop is. Relative weights: half of the old flat odds, so the old ratios hold. */
export const BATTLE_DROP_WEIGHTS = {
  [REALM_APPLE]: 1,
  [SHOP_APPLE]: 4.9,
  [RESPEC_ITEM]: 2,
  [HEX_BOX]: 1,
  [BATTLE_JEWELRY]: 2,
} as const;

// Weights and chances are counted in tenths and hundredths so the seeded
// integer rolls land on exact values.
const CHANCE_BASIS = 10_000;
const WEIGHT_TABLE = Object.entries(BATTLE_DROP_WEIGHTS).map(([item, weight]) => ({ item: item as BattleDrop, tenths: Math.round(weight * 10) }));
const WEIGHT_TOTAL = WEIGHT_TABLE.reduce((sum, { tenths }) => sum + tenths, 0);

/** The drop chance, in percent, after this many Horde or Elite wins in a row without a drop. */
export const battleDropChance = (misses: number) => Math.min(100, BATTLE_DROP_BASE_PERCENT + BATTLE_DROP_STEP_PERCENT * misses);

// --- ROLLS ---
/** The stable receipt id of one battle's drop. */
export const battleReceiptId = (runId: string, stop: number, battle?: number, trial?: TrialVictory) =>
  `${runId}:${stop}${battle ? ':' + battle : ''}${trial ? ':lane' + trial.lane : ''}`;

/** The drop weights, in tenths; a trial win raises Equipment's weight. */
function dropWeights(trial?: TrialVictory) {
  if (!trial || trial.kind === 'skirmish') return { table: WEIGHT_TABLE, total: WEIGHT_TOTAL };
  const trialKind = trial.kind;
  const table = WEIGHT_TABLE.map(entry => entry.item === BATTLE_JEWELRY ? { ...entry, tenths: BATTLE_TRIAL_EQUIPMENT_WEIGHT[trialKind] * 10 } : entry);
  return { table, total: table.reduce((sum, { tenths }) => sum + tenths, 0) };
}

/** Picks which item a drop is, by weight. */
function pickDropItem(key: string, trial?: TrialVictory): BattleDrop {
  const { table, total } = dropWeights(trial);
  let [roll] = nextInt(hashSeed(`villain-run:item-pick:${key}`), total);
  const pick = table.find(({ tenths }) => (roll -= tenths) < 0);
  return pick?.item ?? SHOP_APPLE;
}

/** The World Item one Horde or Elite victory drops, given the dry wins before it. */
export function itemAtVictory(runId: string, stop: number, encounter: GoldEncounter, battle?: number, misses = 0, trial?: TrialVictory): BattleDrop | undefined {
  if (encounter === 'champion') return undefined;
  const key = battleReceiptId(runId, stop, battle, trial);
  const [roll] = nextInt(hashSeed(`villain-run:item-roll:${key}`), CHANCE_BASIS);
  // A trial adds flat points on top of the rising chance.
  const chance = Math.min(100, battleDropChance(misses) + (trial && trial.kind !== 'skirmish' ? BATTLE_TRIAL_DROP_BONUS_PERCENT[trial.kind] : 0));
  return roll < Math.round(chance * 100) ? pickDropItem(key, trial) : undefined;
}

/** Every victory's drop in order, carrying the miss count from one win to the next. */
export function victoryItemDrops(runId: string, victories: readonly GoldVictory[]): (BattleDrop | undefined)[] {
  let misses = 0;
  return victories.map(({ stop, encounter, battle, trial }) => {
    if (encounter === 'champion') return undefined;
    const item = itemAtVictory(runId, stop, encounter, battle, misses, trial);
    misses = item ? 0 : misses + 1;
    return item;
  });
}

/** Each victory's drop with its stable receipt id, for the drops that happened. */
export function victoryDropReceipts(runId: string, victories: readonly GoldVictory[]) {
  const drops = victoryItemDrops(runId, victories);
  return victories.flatMap(({ stop, battle, trial }, index) => {
    const drop = drops[index];
    return drop ? [{ id: battleReceiptId(runId, stop, battle, trial), drop }] : [];
  });
}

/** Replay the original Apple-only roll for runs started before the battle-drop update. */
export function appleAtVictory(runId: string, stop: number, encounter: GoldEncounter, battle?: number): ItemId | undefined {
  if (encounter === 'champion') return undefined;
  const key = battleReceiptId(runId, stop, battle);
  const [realm] = nextInt(hashSeed(`villain-run:realm-apple:${key}`), 100);
  if (realm < 2) return REALM_APPLE;
  return nextInt(hashSeed(`villain-run:apple:${key}`), 100)[0] < 10 ? SHOP_APPLE : undefined;
}

/** The bag-item drops; the Spoils screen and account ledger use the same seeded rolls. Jewelry is credited separately. */
export function victoryItemReceipts(runId: string, victories: readonly GoldVictory[], rising = true) {
  if (!rising) return victories.flatMap(({ stop, encounter, battle }) => {
    const item = appleAtVictory(runId, stop, encounter, battle);
    return item ? [{ id: battleReceiptId(runId, stop, battle), item }] : [];
  });
  return victoryDropReceipts(runId, victories).flatMap(({ id, drop }) => drop === BATTLE_JEWELRY ? [] : [{ id, item: drop }]);
}

// Older victory records stored a nonnegative wave index and paid a flat 10 Gold.
export const goldFromVictoryScore = (score: number): number => score < 0 ? Math.floor(-score) : 10;
