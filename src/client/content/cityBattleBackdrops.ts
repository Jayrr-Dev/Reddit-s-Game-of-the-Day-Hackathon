import { cityBattleStageOf, cityInteriorStem } from '../../shared/game/cityBattleStage';
import { regionIndexOf } from '../../shared/game/kingdom';
import type { RunState } from '../../shared/game/run';
import { battlefieldTerrainOf, type BattleTerrain } from '../components/game/combat/Backdrop';

const INTERIORS = import.meta.glob<string>('../assets/terrain/city-interiors/*.webp',
  { eager: true, query: '?url', import: 'default' });

const APPROACH_TERRAIN = ["King's Road", 'Snowfield', 'Elven Forest', 'Old Aqueduct', 'Volcanic Pass',
  'Starfall Plateau', 'Dune Sea', 'Mountain Pass', 'Castle Gates'] as const;

/** Presentation only: don't fold ordinary city battles into boss music, weather or placement. */
export function cityBattleBackdropOf(run: Pick<RunState, 'area' | 'stop'>): BattleTerrain | undefined {
  const area = run.area;
  if (!area || area.branchCombat || area.curioAmbush || area.restAmbush) return undefined;
  switch (cityBattleStageOf(area)) {
    case 'approach': return battlefieldTerrainOf(APPROACH_TERRAIN[regionIndexOf(run.stop)]);
    case 'gate': return battlefieldTerrainOf('Castle Gates');
    case 'street': return battlefieldTerrainOf(area.site.map === 'Fallen City' ? 'Fallen City' : 'City Square');
    case 'interior': {
      const image = INTERIORS['../assets/terrain/city-interiors/' + cityInteriorStem(area.site.name) + '.webp'];
      return image ? { name: area.site.name + ' interior', image, vanishingX: 50, horizon: 57 }
        : battlefieldTerrainOf(area.site.kind === 'capital' ? 'Throne Hall' : 'Royal Court');
    }
    default: return undefined;
  }
}
