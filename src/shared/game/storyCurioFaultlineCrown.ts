import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const FAULTLINE_CROWN_CURIO = {
  id: 'plan-dominion-escarpment-faultline-crown',
  title: 'Faultline Crown',
  rarity: 'Legendary',
  region: 'Dominion Escarpment',
  siteName: 'Volcanic Pass',
  art: 'highlands',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The mountain spends its lightning underground. A crown of iron hangs above the vent, where a hoist used to turn.',
  choices: [{
    label: 'Fit the Faultline Crown',
    detail: 'Set the mountain’s iron on your brow.',
    curseFamily: 'Conquest',
    effect: { kind: 'runRelic', relic: 'faultlineCrown' },
    outcome: 'The iron does not fit your brow. The mountain bows until it does.',
  }, {
    label: 'Stake the Last Ingot',
    detail: 'Hang the purse from the hoist. A fall can cost 15% of your max HP and can kill you.',
    cost: { kind: 'gold', amount: 235 },
    effect: { kind: 'curioRisk', outcomes: [
      { weight: 50, narration: 'The hoist drags up your purse and an older one by the same knot.', result: { kind: 'gold', amount: 500 } },
      { weight: 50, narration: 'The chain takes your purse. Then the ledge follows it.', result: { kind: 'loseHp', maxHpPercent: 15 } },
    ] },
    outcome: 'You let the hoist make its own judgment.',
  }, {
    label: 'Crack the Keel',
    detail: 'Shatter one Epic or Legendary card on the keel.',
    destroyCopies: { count: 1, eligibility: 'epicPlus' },
    effect: { kind: 'timedModifier', stat: 'bluntDamage', percent: 70, duration: { kind: 'fights', count: 1 } },
    outcome: 'The wagon shakes apart. The crack keeps ringing in the heel of your hand.',
  }],
} as const satisfies StoryCurio;
