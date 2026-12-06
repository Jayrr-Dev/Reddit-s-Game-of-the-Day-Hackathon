import { isLastRegion, PURGATORY_ARENA_TITLE, type AreaSite } from '../../shared/game/conquestAreas.ts';

// Keep the original site key for seeded encounters and saved Story runs.
export function locationDisplayName(name: string): string {
  return name === "Griffon's Watch" ? 'Winterfall' : name;
}

type EncounterArea = { site: Pick<AreaSite, 'name' | 'kind'>; curioAmbush?: { duel?: 'kemor' } };

/** Keep the location shown in combat when the same encounter goes to Spoils of War. */
export function campaignLocationOf(stop: number, area: EncounterArea | undefined): string | undefined {
  if (!area) return undefined;
  if (area.curioAmbush?.duel === 'kemor') return 'Eclipse Basin';
  if (area.site.kind === 'capital' && isLastRegion(stop)) return PURGATORY_ARENA_TITLE;
  return locationDisplayName(area.site.name);
}
