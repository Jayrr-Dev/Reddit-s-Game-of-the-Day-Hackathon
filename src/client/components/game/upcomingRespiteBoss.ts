import { getHero, type HeroId } from '../../../shared/game/heroes.ts';
import { battleNeedsRest } from '../../../shared/game/restSites.ts';
import type { RunState } from '../../../shared/game/run.ts';

/** This is the mandatory combat reset, not a campsite reached from the map. */
export function upcomingRespiteBoss({ area, phase }: Pick<RunState, 'area' | 'phase'>): HeroId | undefined {
  if (phase.kind !== 'rest-site' || phase.style !== 'campfire' || phase.resume || !area?.separateBossWave) return;
  const battle = area.battles[area.battle];
  if (!battleNeedsRest(battle)) return;
  const ids = battle?.waves[area.wave]?.heroIds;
  // Always use the queued fight, not the nominal boss listed for the region.
  return ids?.find(id => getHero(id).tier === 'boss') ?? ids?.[0];
}
