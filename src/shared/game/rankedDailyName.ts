// ===================================================================
// RANKED DAILY NAME
// Each day's Daily Run gets a title from its region and region boss
// (Sam, 2026-12-08), e.g. "Siege of the Glacier March" or
// "Raziel's Last Stand". Seeded by the daily key, so every player on
// the post sees the same name.
// ===================================================================

import { campaignRegionBoss, dailyBossRegion } from './conquestAreas.ts';
import { getHero, type HeroId } from './heroes.ts';
import { hashSeed } from './rng.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { rankedDailyRegion } from './rankedDaily.ts';

// --- TITLE PATTERNS ---
/** Name patterns: region = region name, boss = the boss's own name (title dropped). */
const TITLE_PATTERNS: readonly ((region: string, boss: string) => string)[] = [
  region => 'Siege of the ' + region,
  (_, boss) => boss + "'s Last Stand",
  region => 'The ' + region + ' Reckoning',
  (_, boss) => 'The Fall of ' + boss,
  region => 'Ashes over the ' + region,
  (region, boss) => boss + ' of the ' + region,
  (_, boss) => 'Dethrone ' + boss,
  region => 'Blood in the ' + region,
];

// --- DAY FACTS ---
/** The day's region name and its boss's full name. */
export function rankedDailyFacts(dailyKey: string): { region: string; boss: string; bossId: HeroId } {
  const index = rankedDailyRegion(dailyKey);
  const bossId = campaignRegionBoss(dailyBossRegion(dailyKey));
  return { region: CAMPAIGN_REGION_NAMES[index] ?? 'Unknown Lands', boss: getHero(bossId).name, bossId };
}

// --- NAME ---
/** The Daily Run's title for this day. */
export function rankedDailyTitle(dailyKey: string): string {
  const { region, boss } = rankedDailyFacts(dailyKey);
  // "Grandangel Raziel" -> "Raziel": the rank reads awkwardly inside a title.
  const bossName = boss.split(' ').at(-1) ?? boss;
  const pattern = TITLE_PATTERNS[hashSeed('ranked-daily-title:' + dailyKey) % TITLE_PATTERNS.length]!;
  return pattern(region, bossName);
}
