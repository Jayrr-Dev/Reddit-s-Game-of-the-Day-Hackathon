import { HEX_BOX, REALM_APPLE, RESPEC_ITEM, SHOP_APPLE, type ItemId } from './items.ts';
import { pandoraTrade, type PandoraRunEffect } from './pandora.ts';
import type { StopKind } from './kingdom.ts';
import { hashSeed, nextInt } from './rng.ts';
import { battleRewardMultiplier, KEEP_FIGHTING_GOLD_RATE } from './battleTiers.ts';
import { XP_PER_VICTORY } from './rules.ts';

export type GoldEncounter = Extract<StopKind, 'horde' | 'elite' | 'champion'>;
export type GoldVictory = { stop: number; encounter: GoldEncounter; battle?: number; waves?: number; pushes?: number; xp?: number; bossGoldPenalty?: number; artifactGoldPercent?: number; worldCurseGoldPercent?: number };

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
// Each Story Horde or Elite victory rolls for one World Item. Champions
// skip the roll. Every roll is seeded by run, stop and battle, so
// refreshing or rerolling cards never changes the drop.
// ===================================================================

// --- ODDS ---
/** Chance per Horde or Elite victory, in percent. The values add up to 100. */
export const BATTLE_DROP_PERCENT = {
  [REALM_APPLE]: 2,
  [SHOP_APPLE]: 9.8,
  [RESPEC_ITEM]: 4,
  [HEX_BOX]: 2,
  nothing: 82.2,
} as const;

// Why three rolls: the two Apple rolls are older than the other drops, and
// keeping their seeds means every battle that already dropped an Apple still
// does. The new roll only splits the old "nothing" share (88.2%, written as
// 882 out of 1000) so each new item lands on an exact overall percent.
const NOTHING_SHARE = 882;
const HEX_BOX_SHARE = BATTLE_DROP_PERCENT[HEX_BOX] * 10;
const TOME_SHARE = BATTLE_DROP_PERCENT[RESPEC_ITEM] * 10;

// --- ROLLS ---
const battleKey = (runId: string, stop: number, battle?: number) => `${runId}:${stop}${battle ? ':' + battle : ''}`;

/** The World Item a verified Horde or Elite victory drops, if any. */
export function itemAtVictory(runId: string, stop: number, encounter: GoldEncounter, battle?: number): ItemId | undefined {
  if (encounter === 'champion') return undefined;
  const key = battleKey(runId, stop, battle);
  if (nextInt(hashSeed(`villain-run:realm-apple:${key}`), 100)[0] < 2) return REALM_APPLE;
  if (nextInt(hashSeed(`villain-run:apple:${key}`), 100)[0] < 10) return SHOP_APPLE;
  const [roll] = nextInt(hashSeed(`villain-run:world-item:${key}`), NOTHING_SHARE);
  if (roll < HEX_BOX_SHARE) return HEX_BOX;
  return roll < HEX_BOX_SHARE + TOME_SHARE ? RESPEC_ITEM : undefined;
}

/** The Spoils screen and account ledger use the same seeded battle drops. */
export function victoryItemReceipts(runId: string, victories: readonly GoldVictory[]) {
  return victories.flatMap(({ stop, encounter, battle }) => {
    const item = itemAtVictory(runId, stop, encounter, battle);
    return item ? [{ id: battleKey(runId, stop, battle), item }] : [];
  });
}

// Older victory records stored a nonnegative wave index and paid a flat 10 Gold.
export const goldFromVictoryScore = (score: number): number => score < 0 ? Math.floor(-score) : 10;
