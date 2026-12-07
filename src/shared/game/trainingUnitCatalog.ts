import { campaignPreviewsOf } from './campaignUnitPreview.ts';
import { getCatalogHero, heroArchetypeOf, REGIONAL_UNIT_IDS, unitTypeOf, type HeroId } from './heroes.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import type { HeroArchetype, HeroTier, UnitType } from './types.ts';

const RACE_NAMES = {
  angel: 'Angel', dragon: 'Dragon', beast: 'Beast', human: 'Human', demiHuman: 'Demi-human', demon: 'Demon', sin: 'Sin',
} satisfies Record<UnitType, string>;
const RACE_DETAILS: Partial<Record<HeroId, string>> = {
  elfArcher: 'Elf', elfBladedancer: 'Elf', elfQueen: 'Elf',
  dwarfShieldbearer: 'Dwarf', dwarfMiner: 'Dwarf', dwarfCrossbow: 'Dwarf',
  dwarfMusketeer: 'Dwarf', dwarfCannon: 'Dwarf', dwarfKing: 'Dwarf',
  entSapling: 'Ent', wolfCentaur: 'Centaur', ivoryWerewolf: 'Werewolf',
  grandGriffon: 'Griffon', ballista: 'Siege engine', punchingDummy: 'Construct',
  gate: 'Fortification', blockage: 'Fortification', wall: 'Fortification',
};
const STYLE_NAMES = {
  fighter: 'Fighter', tank: 'Tank', assassin: 'Rogue', ranged: 'Ranged', sniper: 'Sniper', mage: 'Mage', support: 'Support',
} satisfies Record<HeroArchetype, string>;
/** Units whose style tag reads differently from their combat archetype. */
const STYLE_DETAILS: Partial<Record<HeroId, string>> = { wolfCentaur: STYLE_NAMES.mage, valen: 'Paladin' };
const TIERS: readonly HeroTier[] = ['grunt', 'elite', 'officer', 'boss', 'summon'];
const ROSTER_REGIONS = new Map<HeroId, number>();
for (const [region, roster] of REGIONAL_UNIT_IDS.entries()) {
  for (const id of Object.values(roster).flat()) {
    if (!ROSTER_REGIONS.has(id)) ROSTER_REGIONS.set(id, region);
  }
}

/** Presentation labels only; they never alter combat classifications. */
export function trainingUnitLabels(id: HeroId) {
  return { race: RACE_DETAILS[id] ?? RACE_NAMES[unitTypeOf(id)], style: STYLE_DETAILS[id] ?? STYLE_NAMES[heroArchetypeOf(id)] };
}

/** Home roster wins; encounter-only units use their primary campaign appearance. */
export function trainingUnitRegion(id: HeroId): number | undefined {
  const previews = campaignPreviewsOf(id);
  // Mori is listed with the city he guards, while his capital fight stays selectable.
  if (id === 'lightLordMori') {
    const city = previews.find(entry => entry.kind === 'city' && CAMPAIGN_REGION_NAMES[entry.region] === 'Astral Highlands');
    if (city) return city.region;
  }
  return ROSTER_REGIONS.get(id) ?? previews[0]?.region;
}

/** Put each catalog unit in one region, or in Other encounters if it has no current placement. */
export function groupTrainingUnitsByRegion(heroIds: readonly HeroId[]) {
  const groups: { id: string; label: string; heroIds: HeroId[] }[] = CAMPAIGN_REGION_NAMES.map((label, index) =>
    ({ id: 'region-' + index, label, heroIds: [] }));
  const other = { id: 'other', label: 'Other encounters', heroIds: [] as HeroId[] };
  for (const id of new Set(heroIds)) {
    const region = trainingUnitRegion(id);
    const group = region === undefined ? other : groups[region] ?? other;
    group.heroIds.push(id);
  }
  return [...groups, other].filter(group => group.heroIds.length > 0).map(group => ({
    ...group,
    heroIds: group.heroIds.toSorted((a, b) => {
      const first = getCatalogHero(a);
      const second = getCatalogHero(b);
      return TIERS.indexOf(first.tier) - TIERS.indexOf(second.tier) || first.name.localeCompare(second.name);
    }),
  }));
}
