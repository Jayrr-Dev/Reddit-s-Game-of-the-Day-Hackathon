import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const BROKEN_HALO_CURIO = {
  id: 'plan-veiled-wilds-the-grove-of-the-broken-halo',
  title: 'The Grove of the Broken Halo',
  rarity: 'Legendary',
  region: 'Veiled Wilds',
  siteName: 'Fallen Elven Watchstones',
  approach: { map: 'Deep Forest', regionStep: 1 },
  art: 'forest',
  since: STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION,
  description: 'The bent gold still casts a perfect circle. Two green watchstones have folded around it like hands.',
  choices: [{
    label: 'Mend the Halo',
    detail: 'Lay some gold and a piece of your equipment between the watchstones.',
    cost: { kind: 'gold', amount: 240 },
    equipmentStake: { allowEquipped: true },
    effect: { kind: 'runRelic', relic: 'bentMercy' },
    outcome: 'The hands close. When they open, the circle has a new seam, fine as a healed bone.',
  }, {
    label: 'Break the Halo',
    detail: 'Pull the circle apart with your bare hands.',
    curseFamily: 'Conquest',
    effect: { kind: 'timedModifier', stat: 'outgoingDamage', percent: 60, duration: { kind: 'fights', count: 1 } },
    outcome: 'The bright ends pull away from each other. For a moment the grove casts no shadow except yours.',
  }],
} as const satisfies StoryCurio;