// --- BATTLE TRIALS ---
// Sam (2026-12-06): three harder side-lane fights with better spoils than a Skirmish.
//   Challenge: one wave led by an Officer or Elite, alone or with support.
//   Gauntlet:  three waves; the last always has an Officer or Elite (five on older saves).
//   Siege:     five waves; two commanders on wave 4, a siege battery on wave 5 (ten on older saves).
// Rewards climb Challenge < Gauntlet < Siege, all still below a City Boss
// (which always offers Epic cards and boss equipment).

// --- VERSION ---
/** Runs issued at this Conquest version or later can meet trials on area-map lanes. */
export const BATTLE_TRIALS_CONQUEST_VERSION = 87;
/**
 * Sam (2026-12-06): a Siege's last wave has two leaders, every Officer and Elite
 * in Story fights carries a random name, and siege engines (Dwarf Cannon) can lead.
 */
export const SIEGE_COMMAND_CONQUEST_VERSION = 93;
/** Sam (2026-12-06): a Siege's last wave always brings a siege engine. */
export const SIEGE_ENGINE_CONQUEST_VERSION = 94;
/**
 * Sam (2026-12-06): city maps never offer a plain Skirmish. Every city side
 * fight and city entry route (e.g. Side Street Ambush, Toll Watch) is a
 * Challenge or bigger, with stronger enemies.
 */
export const CITY_TRIALS_CONQUEST_VERSION = 96;
/** City fight odds per trial (no Skirmish share). */
export const CITY_TRIAL_PERCENT: Readonly<Record<BattleTrial, number>> = {
  challenge: 30,
  gauntlet: 50,
  siege: 20,
};

// --- KINDS ---
export const BATTLE_TRIALS = ['challenge', 'gauntlet', 'siege'] as const;
export type BattleTrial = (typeof BATTLE_TRIALS)[number];

/** Map and wave labels. */
export const BATTLE_TRIAL_NAMES: Readonly<Record<BattleTrial, string>> = {
  challenge: 'Challenge',
  gauntlet: 'Gauntlet',
  siege: 'Siege',
};

// --- PLACEMENT ---
/**
 * Sam: after the first area every side fight rolls its type. Percent chance per
 * lane or fork fight; the remaining 52% stays a Skirmish.
 */
export const BATTLE_TRIAL_LANE_PERCENT: Readonly<Record<BattleTrial, number>> = {
  challenge: 20,
  gauntlet: 18,
  siege: 5,
};
/** Before v119 the first area (stop 1) kept plain Skirmishes. */
export const BATTLE_TRIAL_FIRST_STOP = 2;
/**
 * Sam (2026-12-07): King's Road showed a row of six Skirmishes. From this
 * version the first area rolls its side fights like every later area.
 */
export const FIRST_AREA_TRIALS_CONQUEST_VERSION = 119;

// --- WAVES ---
/** Wave counts per trial. */
/** New Story runs get a three-wave Gauntlet; issued runs keep their seeded layout. */
export const SHORT_GAUNTLET_CONQUEST_VERSION = 200;
export const SHORT_SIEGE_CONQUEST_VERSION = 201;
export const SIEGE_BALLISTA_FINALE_CONQUEST_VERSION = 204;
export const BATTLE_TRIAL_WAVES: Readonly<Record<BattleTrial, number>> = { challenge: 1, gauntlet: 3, siege: 5 };
export const battleTrialWaveCount = (trial: BattleTrial, version: number, shortTrials = false): number =>
  shortTrials ? BATTLE_TRIAL_WAVES[trial] :
  trial === 'gauntlet' && version < SHORT_GAUNTLET_CONQUEST_VERSION ? 5 :
  trial === 'siege' && version < SHORT_SIEGE_CONQUEST_VERSION ? 10 : BATTLE_TRIAL_WAVES[trial];
/** 1-based wave of a Siege that brings the Elite commander. */
export const SIEGE_ELITE_WAVE = 5;
/** Percent chance that a Siege's second leader is another Officer (otherwise an Elite) where the region has both. */
export const SIEGE_SECOND_OFFICER_PERCENT = 35;
/** Supporting grunts beside a Gauntlet or Siege commander. */
export const TRIAL_COMMANDER_SUPPORT = 2;
/** Percent weights for 0, 1 or 2 grunts beside a Challenge Officer (an Elite always brings 2). */
export const CHALLENGE_OFFICER_SUPPORT_WEIGHTS = [40, 35, 25] as const;

// --- CARD SPOILS ---
/**
 * Per-slot rarity odds of the card reward, before the regional shift.
 * For scale: an ordinary fight is 60/30/7/2/1, a Region Boss 0/0/55/30/15,
 * a City Boss always offers Epic cards.
 */
export const BATTLE_TRIAL_CARD_ODDS: Readonly<Record<BattleTrial, Readonly<Record<'common' | 'uncommon' | 'rare' | 'epic' | 'legendary', number>>>> = {
  challenge: { common: 40, uncommon: 35, rare: 15, epic: 7, legendary: 3 },
  gauntlet: { common: 30, uncommon: 35, rare: 20, epic: 10, legendary: 5 },
  siege: { common: 10, uncommon: 30, rare: 32, epic: 18, legendary: 10 },
};

// --- ITEM DROPS ---
/** Percentage points added to the rising battle-drop chance (10% base, +1.15% per dry win). */
export const BATTLE_TRIAL_DROP_BONUS_PERCENT: Readonly<Record<BattleTrial, number>> = {
  challenge: 10,
  gauntlet: 20,
  siege: 35,
};
/** Equipment's drop weight (2 of 10.9 normally, about 18%): Challenge ~31%, Gauntlet ~40%, Siege ~47%. */
export const BATTLE_TRIAL_EQUIPMENT_WEIGHT: Readonly<Record<BattleTrial, number>> = {
  challenge: 4,
  gauntlet: 6,
  siege: 8,
};
