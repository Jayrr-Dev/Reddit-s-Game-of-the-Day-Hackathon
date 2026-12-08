// ===================================================================
// UNIT NICKNAMES
// Officers and Elites in v93+ Story fights carry a seeded random name, so
// the same run always names the same unit the same way. The unit type
// stays on the unit (heroId); only the shown name changes.
// ===================================================================
import { SIEGE_COMMAND_CONQUEST_VERSION } from '../constants/battleTrials.ts';
import { OFFICER_TITLES, REGION_NICKNAMES } from '../constants/unitNicknames.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { getHero, heroTierOf, type HeroId } from './heroes.ts';
import { hashSeed, pickOne } from './rng.ts';

// --- TYPES ---
type NamedUnit = { uid: number; heroId: HeroId; nickname?: string; nicknameType?: string };

// --- NAMES ---
/** A seeded name for one unit, or undefined for grunts, bosses and summons. */
export function unitNicknameOf(heroId: HeroId, region: number, seedKey: string): string | undefined {
  const { tier } = getHero(heroId);
  if (tier !== 'officer' && tier !== 'elite') return undefined;
  const pool = REGION_NICKNAMES[region] ?? REGION_NICKNAMES[0]!;
  const [name, next] = pickOne(hashSeed('unit-nickname:' + seedKey), pool);
  return tier === 'officer' ? pickOne(next, OFFICER_TITLES)[0] + ' ' + name : name;
}

/** A unit's rank: its unit name, which carries no personal name ("Ranger", "Paladin"). */
export const unitRoleOf = (heroId: HeroId): string => getHero(heroId).name;

/** The small line under a named unit: its region and role, e.g. "Gilded Lowlands Ranger". */
export const regionalTypeLine = (heroId: HeroId, region: number): string => {
  const regionName = CAMPAIGN_REGION_NAMES[region];
  return regionName ? `${regionName} ${unitRoleOf(heroId)}` : unitRoleOf(heroId);
};

/** The type line a named unit shows; units named before region lines show their bare role. */
export const unitTypeLine = (unit: { heroId: HeroId; nicknameType?: string | undefined; artusPriest?: true }): string =>
  unit.artusPriest && heroTierOf(unit) === 'officer' ? 'Officer' : unit.nicknameType ?? unitRoleOf(unit.heroId);

/** Names the Officers and Elites of a freshly spawned wave; older runs and other fights are untouched. */
export function withUnitNicknames<T extends NamedUnit>(units: readonly T[], version: number, region: number, seedKey: string): T[] {
  if (version < SIEGE_COMMAND_CONQUEST_VERSION) return [...units];
  const taken = new Set<string>();
  return units.map(unit => {
    // Re-roll a clash a few times so two leaders of one wave rarely share a name.
    let nickname: string | undefined;
    for (let attempt = 0; attempt < 4 && (nickname === undefined || taken.has(nickname)); attempt++)
      nickname = unitNicknameOf(unit.heroId, region, seedKey + ':' + unit.uid + ':' + attempt);
    if (!nickname) return unit;
    taken.add(nickname);
    return { ...unit, nickname, nicknameType: regionalTypeLine(unit.heroId, region) };
  });
}

/** The name a unit is shown with: its nickname, else its unit type. */
export const unitDisplayName = (unit: { heroId: HeroId; nickname?: string | undefined }): string => unit.nickname ?? getHero(unit.heroId).name;
