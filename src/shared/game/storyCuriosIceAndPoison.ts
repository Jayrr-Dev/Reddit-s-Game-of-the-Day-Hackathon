import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const ICE_AND_POISON_CURIOS: readonly StoryCurio[] = [
  {
    id: 'rare-glacier-march-the-hail-door', title: 'The Hail Door', region: 'Glacier March', rarity: 'Rare', art: 'snow', since,
    description: 'The hinges rattle inward, though the wind is at your back. A ranger’s old waymark still hangs above the frame.',
    choices: [
      { label: 'Cup the Meltwater', detail: '', effect: { kind: 'heal', amount: 13 },
        outcome: 'The water tastes of stone. The ache in your jaw goes quiet.' },
      { label: 'Lift the Inner Latch', detail: '', cost: { kind: 'hp', amount: 10 },
        effect: { kind: 'timedModifier', stat: 'iceDamage', percent: 10, duration: { kind: 'region' } },
        outcome: 'A hailstone cuts your knuckle and hangs above it, refusing to fall.' },
    ],
  },
  {
    id: 'rare-veiled-wilds-a-place-for-bad-teeth', title: 'A Place for Bad Teeth', region: 'Veiled Wilds', rarity: 'Rare', art: 'forest', since,
    description: 'The little bones keep surfacing in the same shape.',
    choices: [
      { label: 'Cut Out a Barb', detail: '', destroyCopies: { count: 1, eligibility: 'nonstarterNonJudgement' }, effect: { kind: 'heal', amount: 10 },
        outcome: 'The barb comes free with the card tangled around it. The pain stops before the dripping does.' },
      { label: 'Lay a Coin on the Raft', detail: '', cost: { kind: 'gold', amount: 25 },
        effect: { kind: 'timedModifier', stat: 'poisonDamage', percent: 10, duration: { kind: 'region' } },
        outcome: 'The raft tilts and a fine green film runs off the wood, against the current.' },
    ],
  },
  {
    id: 'rare-veiled-wilds-a-seed-behind-glass', title: 'A Seed Behind Glass', region: 'Veiled Wilds', rarity: 'Rare', art: 'forest', since,
    description: 'A root has grown around the lock from the inside.',
    choices: [
      { label: 'Set the Case in Water', detail: '', effect: { kind: 'timedModifier', stat: 'poisonDamage', percent: 15, duration: { kind: 'fights', count: 1 } },
        outcome: 'The glass sweats green. A single thread of color runs from the case into the water.' },
      { label: 'Take the Black Seed', detail: 'The root twists around your wrist before the lock opens.', randomWorldCurse: true,
        effect: { kind: 'tieredCard', primary: 'poisonRare', fallback: 'poisonEpic', primaryChance: 85 },
        outcome: 'You lift the seed free. Something else comes loose with it, folded where the root had been.' },
    ],
  },
];
