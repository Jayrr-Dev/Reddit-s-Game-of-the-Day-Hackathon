// ===================================================================
// RANKED DAILY BOONS (CURSE OR BLESSING)
// After the 5th draft pick the Daily player takes a Curse or a Blessing
// (Sam, 2026-12-08). Curses are the Sin tradeoffs (a big upside and a
// drawback); Blessings are pure upsides tuned so no Blessing ever beats a
// Curse's upside. Engine side: run.ts reads rankedDailyBoonStats.
// ===================================================================

import { HELL_CURSE_RULES, type HellCurseId } from './hellArtifactRelics.ts';
import type { BorrowedStat, BorrowedStats } from './borrowedPowers.ts';
import { hashSeed, pickDistinct } from './rng.ts';

// --- TYPES ---
export type RankedDailyBoonKind = 'curse' | 'blessing';
/** One Daily Blessing: a single stat with no drawback. */
export type RankedDailyBlessing = { name: string; stat: BorrowedStat; amount: number; detail: string };
/** A boon as the picker shows it. */
export type RankedDailyBoon = { id: string; kind: RankedDailyBoonKind; name: string; detail: string; stat: BorrowedStat };

// --- CONSTANTS ---
/** Curses or Blessings shown after the player picks a side. */
export const RANKED_DAILY_BOON_CHOICES = 3;
/** The boon comes after this many draft picks. */
export const RANKED_DAILY_BOON_AFTER_PICK = 5;

/**
 * Daily Curses: the Sin tradeoffs that only touch battle stats. WHY these
 * are left out: Gilded Debt pays in Gold (a short Daily barely spends it) and
 * the Bleed Crimson Fixation repeats a name already in the pool.
 */
type DailyCurseId = Exclude<HellCurseId, 'greed-credit' | 'lust-crimson-fixation-bleed'>;
const DAILY_CURSE_IDS = (Object.keys(HELL_CURSE_RULES) as HellCurseId[])
  .filter((id): id is DailyCurseId => id !== 'greed-credit' && id !== 'lust-crimson-fixation-bleed');

/**
 * Daily Blessings (Sam, 2026-12-08: "it never beats the curses' upsides").
 * WHY these numbers: each is at most 40% of the smallest Curse upside on the
 * same stat (damage Curses give +25%, Guard +35%, Healing +30%, Accuracy +15,
 * flat Guard +5), so a free Blessing is always the safer, weaker pick. Energy
 * and Draw have no Blessing at all, since +1 of either outweighs any Curse.
 */
export const RANKED_DAILY_BLESSINGS = {
  'blessing-melee': { name: 'Blessed Edge', stat: 'meleePercent', amount: 10, detail: '+10% Melee damage.' },
  'blessing-ranged': { name: 'Blessed Aim', stat: 'rangePercent', amount: 10, detail: '+10% Ranged damage.' },
  'blessing-magic': { name: 'Blessed Word', stat: 'magicPercent', amount: 10, detail: '+10% Magic damage.' },
  'blessing-affliction': { name: 'Blessed Malice', stat: 'afflictionDamagePercent', amount: 10, detail: '+10% Affliction damage.' },
  'blessing-guard': { name: 'Blessed Shield', stat: 'shieldPercent', amount: 12, detail: '+12% Guard gained.' },
  'blessing-ward': { name: 'Blessed Stone', stat: 'shieldFlat', amount: 2, detail: 'Guard +2 on cards.' },
  'blessing-healing': { name: 'Blessed Water', stat: 'healingPercent', amount: 12, detail: '+12% Healing in battle.' },
  'blessing-accuracy': { name: 'Blessed Sight', stat: 'accuracyPercent', amount: 5, detail: '+5 percentage points of Accuracy.' },
} as const satisfies Record<string, RankedDailyBlessing>;
type BlessingId = keyof typeof RANKED_DAILY_BLESSINGS;
const BLESSING_IDS = Object.keys(RANKED_DAILY_BLESSINGS) as BlessingId[];

// --- LOOKUP ---
/** True for a Daily Curse id. */
const isDailyCurse = (id: string): id is DailyCurseId => (DAILY_CURSE_IDS as readonly string[]).includes(id);
/** True for a Daily Blessing id. */
const isDailyBlessing = (id: string): id is BlessingId => Object.hasOwn(RANKED_DAILY_BLESSINGS, id);

/** A boon's display entry, or undefined for an unknown id. */
export function rankedDailyBoon(id: string): RankedDailyBoon | undefined {
  if (isDailyCurse(id)) {
    const rule = HELL_CURSE_RULES[id];
    return { id, kind: 'curse', name: rule.name, detail: rule.detail, stat: rule.benefit.stat };
  }
  if (isDailyBlessing(id)) {
    const blessing = RANKED_DAILY_BLESSINGS[id];
    return { id, kind: 'blessing', name: blessing.name, detail: blessing.detail, stat: blessing.stat };
  }
  return undefined;
}

/** The day's 3 Curses or 3 Blessings: the same for every player on a post. */
export function rankedDailyBoonOffers(dailyKey: string, kind: RankedDailyBoonKind): readonly RankedDailyBoon[] {
  const pool: readonly string[] = kind === 'curse' ? DAILY_CURSE_IDS : BLESSING_IDS;
  const [ids] = pickDistinct(hashSeed(dailyKey + ':ranked-daily-boon:' + kind), pool, RANKED_DAILY_BOON_CHOICES);
  return ids.flatMap(id => rankedDailyBoon(id) ?? []);
}

// --- ENGINE ---
/** Battle stats a taken boon adds: a Curse's upside and drawback, or a Blessing's one stat. */
export function rankedDailyBoonStats(id: string | undefined): BorrowedStats | undefined {
  if (!id) return undefined;
  if (isDailyCurse(id)) {
    const { benefit, drawback } = HELL_CURSE_RULES[id];
    return { [drawback.stat]: drawback.amount, [benefit.stat]: benefit.amount };
  }
  return isDailyBlessing(id) ? { [RANKED_DAILY_BLESSINGS[id].stat]: RANKED_DAILY_BLESSINGS[id].amount } : undefined;
}

/** The smallest Curse upside on each stat (the ceiling every Blessing stays under). */
export function smallestCurseUpsides(): Partial<Record<BorrowedStat, number>> {
  const upsides: Partial<Record<BorrowedStat, number>> = {};
  for (const id of DAILY_CURSE_IDS) {
    const { stat, amount } = HELL_CURSE_RULES[id].benefit;
    upsides[stat] = Math.min(upsides[stat] ?? Infinity, amount);
  }
  return upsides;
}
