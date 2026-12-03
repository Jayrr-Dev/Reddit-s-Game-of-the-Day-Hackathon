/** Run-only, unique Curio relics. Carried effects never use equipment slots or shop loot. */
export const STORY_CURIO_RELICS = {
  bentMercy: { name: 'Bent Mercy', rarity: 'Legendary', onlyBelowHpPercent: 25, restoreHpPercent: 40 },
  coalOath: { name: 'Coal Oath', rarity: 'Legendary', firstAttackBurn: 10, healingReductionPercent: 25 },
  falseNorth: { name: 'False North', rarity: 'Legendary', wakeAfterVictories: 3, battleGoldMultiplier: 2 },
  faultlineCrown: {
    name: 'Faultline Crown', rarity: 'Legendary',
    firstKnockbackExtraRows: 2, healingReductionPercent: 20,
  },
} as const;

export type StoryCurioRelicId = keyof typeof STORY_CURIO_RELICS;

export const faultlineCrown = STORY_CURIO_RELICS.faultlineCrown;

export const storyCurioRelicHealingReduction = (relics?: readonly StoryCurioRelicId[]) =>
  (relics?.includes('faultlineCrown') ? faultlineCrown.healingReductionPercent : 0) +
  (relics?.includes('coalOath') ? STORY_CURIO_RELICS.coalOath.healingReductionPercent : 0);
