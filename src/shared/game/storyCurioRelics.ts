/** Run-only, unique Curio relics. Carried effects never use equipment slots or shop loot. */
export const STORY_CURIO_RELICS = {
  muteTrumpet: { name: 'Mute Trumpet', rarity: 'Legendary', openingGuard: 30, openingDrawPenalty: 1,
    summary: 'First turn each fight: +30 Guard, −1 Draw.' },
  censerOfPassage: { name: 'Censer of Passage', rarity: 'Legendary', healingReductionPercent: 20,
    summary: 'Your first missed hit each fight becomes a Graze. Healing Received −20%.' },
  bentMercy: { name: 'Bent Mercy', rarity: 'Legendary', onlyBelowHpPercent: 25, restoreHpPercent: 40,
    summary: 'Once per run, win a fight below 25% HP to restore 40% max HP.' },
  coalOath: { name: 'Coal Oath', rarity: 'Legendary', firstAttackBurn: 10, healingReductionPercent: 25,
    summary: 'Your first attack each fight applies 10 Burn. Healing Received −25%.' },
  falseNorth: { name: 'False North', rarity: 'Legendary', wakeAfterVictories: 3, battleGoldMultiplier: 2,
    summary: 'After 3 more victories, battle Gold is doubled.' },
  faultlineCrown: {
    name: 'Faultline Crown', rarity: 'Legendary',
    firstKnockbackExtraRows: 2, healingReductionPercent: 20,
    summary: 'Your first knockback each fight pushes 2 extra rows. Healing Received −20%.',
  },
} as const;

export type StoryCurioRelicId = keyof typeof STORY_CURIO_RELICS;

export const HEAVEN_SERVICE_RELICS = ['muteTrumpet', 'censerOfPassage'] as const;
export const faultlineCrown = STORY_CURIO_RELICS.faultlineCrown;

export const storyCurioRelicHealingReduction = (relics?: readonly StoryCurioRelicId[]) =>
  (relics?.includes('faultlineCrown') ? faultlineCrown.healingReductionPercent : 0) +
  (relics?.includes('coalOath') ? STORY_CURIO_RELICS.coalOath.healingReductionPercent : 0) +
  (relics?.includes('censerOfPassage') ? STORY_CURIO_RELICS.censerOfPassage.healingReductionPercent : 0);
