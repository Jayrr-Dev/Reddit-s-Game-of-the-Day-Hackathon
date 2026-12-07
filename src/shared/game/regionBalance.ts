import { battleRewardMultiplier } from './battleTiers.ts';
import { GILDED_BOSS_MIGHT } from './gildedBossMight.ts';

export const CAMPAIGN_REGION_NAMES = [
  'Gilded Lowlands', 'Glacier March', 'Veiled Wilds', 'Threefold Reach', 'Dominion Escarpment',
  'Astral Highlands', 'Dawnfire Basin', 'Twin Eclipse Range', 'World Summit',
] as const;

export const REGION_BALANCE = [
  // Starter-deck checks at actual arrival levels rule out the original full-deck estimates.
  { challenge: 6, arrival: 3, scale: 1.00, bossMight: GILDED_BOSS_MIGHT.grandangelCambiel.banded, skirmishXp: 85 },
  { challenge: 14, arrival: 12, scale: 1.75, bossMight: 2.25, skirmishXp: 280 },
  { challenge: 23, arrival: 21, scale: 2.61, bossMight: 2.65, skirmishXp: 400 },
  { challenge: 32, arrival: 29, scale: 3.21, bossMight: 2.85, skirmishXp: 545 },
  { challenge: 42, arrival: 40, scale: 4.12, bossMight: 3.90, skirmishXp: 835 },
  { challenge: 52, arrival: 49, scale: 5.15, bossMight: 4.65, skirmishXp: 1050 },
  { challenge: 63, arrival: 60, scale: 6.41, bossMight: 1.75, skirmishXp: 1520 },
  { challenge: 74, arrival: 71, scale: 7.07, bossMight: 1.48, skirmishXp: 1855 },
  { challenge: 85, arrival: 83, scale: 7.44, bossMight: 1.146, skirmishXp: 2290 },
] as const;

export const regionBalanceOf = (index: number) =>
  REGION_BALANCE[index] ?? REGION_BALANCE[REGION_BALANCE.length - 1]!;

// --- SLOW LEVELING ---
/** Runs issued from this version level half as fast (Sam, 2026-12-07: "double the exp needed"). */
export const SLOW_LEVELING_CONQUEST_VERSION = 120;
/**
 * Share of battle XP a slow-leveling run earns. Halving the XP earned doubles the
 * fights per level without changing the level curve, so nobody's saved profile
 * level drops: the profile level is rebuilt from lifetime XP earned, not stored.
 */
const SLOW_LEVELING_XP_PERCENT = 50;
/** Runs issued from this version earn 1 skill point every second level (Sam, 2026-12-07). */
export const HALF_SKILL_POINTS_CONQUEST_VERSION = 123;

/** Full XP up to the region's expected arrival level, then 15 points less per level to a 10% floor. */
export function regionBattleXp(index: number, playerLevel: number, waves?: number, conquestVersion = 0) {
  const { arrival, skirmishXp } = regionBalanceOf(index);
  const percent = Math.max(10, 100 - 15 * Math.max(0, playerLevel - arrival));
  const pace = conquestVersion >= SLOW_LEVELING_CONQUEST_VERSION ? SLOW_LEVELING_XP_PERCENT : 100;
  return Math.round(skirmishXp * battleRewardMultiplier(waves) * percent / 100 * pace / 100);
}
