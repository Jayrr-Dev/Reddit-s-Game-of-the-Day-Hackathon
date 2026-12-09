import { BATTLE_TRIAL_NAMES } from '../../shared/constants/battleTrials.ts';
import type { AreaBattle } from '../../shared/game/conquestAreas.ts';
import { getHero } from '../../shared/game/heroes.ts';
import { isSiegeHero } from '../../shared/game/siegePullRules.ts';
import { battleTierName } from '../../shared/game/battleTiers.ts';
import { storyFightTier } from '../../shared/game/mapVisits.ts';

export type WaveDifficulty = 'standard' | 'hard' | 'very-hard' | 'boss';

export type CombatWaveProgress = {
  encounter: string;
  waveName?: string;
  composition?: string;
  waveIndex: number;
  difficulties: readonly WaveDifficulty[];
};

function waveDifficulty(wave: AreaBattle['waves'][number]): WaveDifficulty {
  const tiers = wave.heroIds.map(id => getHero(id).tier);
  if (tiers.includes('boss')) return 'boss';
  const leaders = tiers.filter(tier => tier === 'officer' || tier === 'elite').length;
  if (wave.heroIds.some(isSiegeHero) || leaders > 1) return 'very-hard';
  if (leaders === 1) return 'hard';
  return 'standard';
}

const RANKS = [['grunt', 'Grunt'], ['elite', 'Elite'], ['officer', 'Officer'], ['boss', 'Boss'], ['summon', 'Summon']] as const;
function rankComposition(wave: AreaBattle['waves'][number] | undefined): string {
  const counts = new Map<string, number>();
  for (const id of wave?.heroIds ?? []) {
    const tier = getHero(id).tier;
    counts.set(tier, (counts.get(tier) ?? 0) + 1);
  }
  return RANKS.flatMap(([tier, label]) => {
    const count = counts.get(tier) ?? 0;
    return count ? [count + ' ' + label + (count === 1 ? '' : (label === 'Boss' ? 'es' : 's'))] : [];
  }).join(' · ');
}

/** Use the wave plan saved with the encounter, including older versions' longer trials. */
export function combatWaveProgress(
  battle: Pick<AreaBattle, 'trial' | 'waves'>,
  battleIndex: number,
  battleCount: number,
  waveIndex: number,
  useStoryTiers: boolean,
): CombatWaveProgress {
  const waves = battle.waves.length;
  const name = battle.waves[waveIndex]?.name;
  const tier = battle.trial
    ? BATTLE_TRIAL_NAMES[battle.trial]
    : useStoryTiers ? storyFightTier(waves) : battleTierName(waves);
  return {
    encounter: tier ?? 'Battle ' + (battleIndex + 1) + '/' + battleCount,
    ...(waveIndex > 0 && name && name !== tier && { waveName: name }),
    waveIndex,
    composition: rankComposition(battle.waves[waveIndex]),
    difficulties: battle.waves.map(waveDifficulty),
  };
}

/** The named trial comes from the encounter, not its number of waves. */
export function combatBattleTitle(
  battle: Pick<AreaBattle, 'trial' | 'waves'>,
  battleIndex: number,
  battleCount: number,
  waveIndex: number,
  useStoryTiers: boolean,
): string {
  const progress = combatWaveProgress(battle, battleIndex, battleCount, waveIndex, useStoryTiers);
  return combatWaveProgressLabel(progress);
}

export function combatWaveProgressLabel({ encounter, waveName, waveIndex, difficulties }: CombatWaveProgress): string {
  return encounter + ' · Wave ' + (waveIndex + 1) + '/' + difficulties.length
    + (waveName ? ' · ' + waveName : '');
}
