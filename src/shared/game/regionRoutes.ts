import { regionIndexOf, regionName } from './kingdom.ts';
import type { ConquestVersion } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';

export type RegionChoice = 0 | 1;

// Real battlefield anchors for each route. New pairs open at the same difficulty.
const REGIONS = [
  [{ name: "King's Road", map: "King's Road" }, { name: 'Riverlands', map: 'River Bridge' }],
  [{ name: 'Monastery', map: 'Monastery' }, { name: 'Elven Reach', map: 'Elven Forest' }],
  [{ name: 'Castle Gates', map: 'Castle Gates' }, { name: 'The Undercroft', map: 'Dungeon' }],
  [{ name: 'Royal Court', map: 'Royal Court' }, { name: 'The Fallen City', map: 'Fallen City' }],
  [{ name: 'Throne Room', map: 'Throne Hall' }, { name: 'The Ash March', map: 'Volcanic Pass' }],
] as const;
const UPRISING = [{ name: 'Highland Uprising', map: 'Mountain Pass' }, { name: 'Dune Uprising', map: 'Dune Sea' }] as const;

const LATE_REGIONS = [
  [{ name: 'Dawn Dominion', map: 'Royal Court' }, { name: 'The Sun March', map: 'Dune Sea' }],
  [{ name: 'Eclipse Dominion', map: 'Fallen City' }, { name: 'Lunar Reach', map: 'Mountain Pass' }],
  [{ name: "Heaven's Gate", map: 'Castle Gates' }, { name: 'The Last Dominion', map: 'Throne Hall' }],
] as const;

const CAMPAIGN_REGIONS = [
  [{"name":"King's Road","map":"King's Road"},{"name":"Riverlands","map":"River Bridge"}],
  [{"name":"White March","map":"Snowfield"},{"name":"Frozen Crossing","map":"Frozen Lake"}],
  [{"name":"Elven Reach","map":"Elven Forest"},{"name":"Marsh Road","map":"Marsh"}],
  [{"name":"Cathedral Way","map":"Cathedral Nave"},{"name":"Royal Court","map":"Royal Court"}],
  [{"name":"Deep Forge","map":"Dwarf Forge Hall"},{"name":"The Ash March","map":"Volcanic Pass"}],
  [{"name":"Starfall Road","map":"Starfall Plateau"},{"name":"Old Observatory","map":"Ancient Ruins"}],
  [{"name":"Dawn Dominion","map":"Desert Palace"},{"name":"The Sun March","map":"Dune Sea"}],
  [{"name":"Eclipse Dominion","map":"Dragon Roost"},{"name":"Lunar Reach","map":"Mountain Pass"}],
  [{"name":"The Last Dominion","map":"Throne Hall"},{"name":"Heaven's Gate","map":"Castle Gates"}],
] as const;

/** Story runs (v4 and later) follow the regional atlas; older daily runs keep the Kingdom routes. */
const isCampaign = (conquest: boolean | ConquestVersion | undefined): boolean => typeof conquest === 'number' && conquest >= 4;

/** V4+ names follow the regional atlas without changing earlier saves. */
export const regionChoices = (index: number, conquest: boolean | ConquestVersion = false) =>
  (isCampaign(conquest) ? CAMPAIGN_REGIONS[index] : undefined) ??
  REGIONS[index - 1] ?? (conquest ? LATE_REGIONS[index - 6] : undefined) ?? UPRISING;
export const isRegionChoice = (value: unknown): value is RegionChoice => value === 0 || value === 1;

type RegionState = { stop: number; phase: { kind: string }; stats: { regionsConquered: number }; conquestVersion?: ConquestVersion; regionPath?: Partial<Record<number, RegionChoice>> };
export const chosenRegion = (run: Pick<RegionState, 'stop' | 'regionPath'>) =>
  run.regionPath?.[regionIndexOf(run.stop)];

export function regionOfRun(run: Pick<RegionState, 'stop' | 'regionPath' | 'conquestVersion'>) {
  const index = regionIndexOf(run.stop);
  const choice = chosenRegion(run);
  // Story regions are atlas regions; both of their routes lead into the same one.
  const campaign = isCampaign(run.conquestVersion) ? CAMPAIGN_REGION_NAMES[index] : undefined;
  return campaign ?? (choice === undefined ? regionName(index) : regionChoices(index, run.conquestVersion)[choice].name);
}

export function canChooseRegion(run: RegionState) {
  const index = regionIndexOf(run.stop);
  return index > 0 && run.phase.kind === 'route' && (run.stop - 1) % STOPS_PER_REGION === 0 &&
    run.stats.regionsConquered >= index && chosenRegion(run) === undefined;
}

