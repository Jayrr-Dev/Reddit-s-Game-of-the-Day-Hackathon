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

// --- IN-AREA STOPS ---
/** Phases that happen inside an entered area, so the run bar names the area. */
const AREA_PHASES: ReadonlySet<string> = new Set(['area-camp', 'sin-curio', 'rest-site', 'greed-bargain']);

/** The area a shop, rest stop or bargain sits in; undefined outside an area. */
export function areaPhaseLocationOf(phase: string, area: { site: Pick<AreaSite, 'name'> } | undefined): string | undefined {
  return area && AREA_PHASES.has(phase) ? locationDisplayName(area.site.name) : undefined;
}
