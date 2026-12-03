import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const PYRE_CURIO = {
  id: 'plan-dawnfire-basin-the-pyre-that-refused-dawn',
  title: 'The Pyre That Refused Dawn',
  rarity: 'Legendary',
  region: 'Dawnfire Basin',
  siteName: 'Outer Fire Terraces',
  approach: { map: 'Desert Palace', regionStep: 0 },
  art: 'dunes',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The sun has moved. The shadow has not. Under the outer palace steps, a blue flame leans out of a cold hearth.',
  choices: [{
    label: 'Carry the First Ember',
    detail: 'Reach for the flame that did not go out.',
    curseFamily: 'Death',
    effect: { kind: 'runRelic', relic: 'coalOath' },
    outcome: 'The coal cools in your palm. Its shadow keeps burning.',
  }, {
    label: 'Feed It Steel',
    detail: 'Feed the pyre two Epic or Legendary cards. Neither returns.',
    destroyCopies: { count: 2, eligibility: 'epicPlus' },
    effect: { kind: 'randomLegendaryEquipment' },
    outcome: 'Two pieces of steel fold into the fire. Something the flame could not soften rolls out.',
  }, {
    label: 'Turn the Pyre Out',
    detail: 'Stand beneath the coals as you overturn them.',
    cost: { kind: 'hp', amount: 25 },
    effect: { kind: 'timedModifier', stat: 'directAttackDamage', percent: 65, duration: { kind: 'fights', count: 1 } },
    outcome: 'The hearth goes dark at last. Heat follows you down the steps.',
  }],
} as const satisfies StoryCurio;
