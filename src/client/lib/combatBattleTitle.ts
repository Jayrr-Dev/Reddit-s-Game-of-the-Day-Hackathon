import { BATTLE_TRIAL_NAMES } from '../../shared/constants/battleTrials.ts';
import type { AreaBattle } from '../../shared/game/conquestAreas.ts';
import { battleTierName } from '../../shared/game/battleTiers.ts';
import { storyFightTier } from '../../shared/game/mapVisits.ts';

/** The named trial comes from the encounter, not its number of waves. */
export function combatBattleTitle(
  battle: Pick<AreaBattle, 'trial' | 'waves'>,
  battleIndex: number,
  battleCount: number,
  waveIndex: number,
  useStoryTiers: boolean,
): string {
  const waves = battle.waves.length;
  const waveName = battle.waves[waveIndex]?.name;
  const tier = battle.trial
    ? BATTLE_TRIAL_NAMES[battle.trial]
    : useStoryTiers ? storyFightTier(waves) : battleTierName(waves);
  return (tier ?? 'Battle ' + (battleIndex + 1) + '/' + battleCount)
    + ' · Wave ' + (waveIndex + 1) + '/' + waves
    + (waveIndex > 0 && waveName && waveName !== tier ? ' · ' + waveName : '');
}
