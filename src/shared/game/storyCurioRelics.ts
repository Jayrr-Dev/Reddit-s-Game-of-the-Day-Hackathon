/** Run-only, unique Curio relics. Carried effects never use equipment slots or shop loot. */
export const STORY_CURIO_RELICS = {
  faultlineCrown: {
    name: 'Faultline Crown', rarity: 'Legendary',
    firstKnockbackExtraRows: 2, healingReductionPercent: 20,
  },
} as const;

export type StoryCurioRelicId = keyof typeof STORY_CURIO_RELICS;

export const faultlineCrown = STORY_CURIO_RELICS.faultlineCrown;

export const storyCurioRelicHealingReduction = (relics?: readonly StoryCurioRelicId[]) =>
  relics?.includes('faultlineCrown') ? faultlineCrown.healingReductionPercent : 0;
