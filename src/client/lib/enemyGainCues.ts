import type { HeroUnit, StatusId } from '../../shared/game/types';

const MAJOR_GAINS: readonly StatusId[] = [
  'might', 'surge', 'hone', 'wrath', 'bane', 'sharpshooter', 'berserker', 'armor', 'reinforce',
];

/** Read gains on units already on the field; a spawn or refresh is not a buff cast. */
export function enemyGainCues(before: readonly HeroUnit[], after: readonly HeroUnit[]) {
  let guard = false;
  let major = false;
  for (const unit of after) {
    const old = before.find(prior => prior.uid === unit.uid && prior.heroId === unit.heroId);
    if (!old || unit.hp <= 0) continue;
    guard ||= unit.guard > old.guard;
    // Ascension grants Protection as it starts; keep its wing cue on its own.
    if (unit.heroId === 'archangelMikhael' && unit.statuses.aloft > old.statuses.aloft) continue;
    major ||= unit.statuses.protection > old.statuses.protection ||
      unit.statuses.invincible > old.statuses.invincible ||
      MAJOR_GAINS.some(id => unit.statuses[id] - old.statuses[id] >= 3);
  }
  return { guard, major };
}
