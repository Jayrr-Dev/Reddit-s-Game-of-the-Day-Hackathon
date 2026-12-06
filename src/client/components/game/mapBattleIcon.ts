import { BATTLE_TRIAL_NAMES, BATTLE_TRIALS, type BattleTrial } from '../../../shared/constants/battleTrials.ts';
import type { AreaMapNode } from '../../../shared/game/areaMap.ts';
import type { AreaBattle } from '../../../shared/game/conquestAreas.ts';
import { storyFightTier } from '../../../shared/game/mapVisits.ts';
import { battleNeedsRest } from '../../../shared/game/restSites.ts';

export type MapBattleIcon = BattleTrial | 'ambush' | 'patrol' | 'skirmish' | 'regimental' | 'grand';

/** Graphic only; fog, reachability and the label are still owned by the map. */
export function mapBattleIcon(node: AreaMapNode, battle: AreaBattle | undefined): MapBattleIcon | undefined {
  if (node.kind === 'skirmish') return node.skirmish?.trial ?? node.skirmish?.openingGuard ?? 'skirmish';
  if (node.kind !== 'battle') return;
  if (node.approach !== undefined) {
    // The approach node names its own roll; the area's battle may belong to the other approach.
    return BATTLE_TRIALS.find(trial => BATTLE_TRIAL_NAMES[trial] === node.label)
      ?? (node.label === 'Side Street Ambush' ? 'ambush' : 'skirmish');
  }
  if (battleNeedsRest(battle) || battle?.finish === 'endless-boss') return 'grand';
  if (battle?.trial) return battle.trial;
  if (battle?.openingGuard) return battle.openingGuard;
  if (battle?.villageStage === 'approach') return 'skirmish';
  if (battle?.villageStage === 'patrol') return 'patrol';
  const tier = storyFightTier(battle?.waves.length ?? 1);
  return tier === 'Grand Battle' ? 'grand' : tier === 'Regimental' ? 'regimental' : 'skirmish';
}
