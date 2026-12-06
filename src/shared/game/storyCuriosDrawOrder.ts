import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const DRAW_ORDER_CURIOS = [
  {
    id: 'rare-gilded-lowlands-millers-first-cut', title: "Miller's First Cut", rarity: 'Rare', since,
    region: 'Gilded Lowlands', art: 'ruins',
    description: 'The millstone catches on a tooth that was never carved.',
    choices: [
      { label: 'Set the First Tooth', detail: 'Reset the wheel before the flood catches it.',
        cost: { kind: 'gold', amount: 45 }, effect: { kind: 'drawOrder', max: 1, nonStarter: true },
        outcome: 'The stone comes around once. One tooth is always there before the rest.' },
      { label: 'Pull the Cracked Tooth', detail: 'The old stone will take a page with it.',
        destroyCopies: { count: 1, eligibility: 'nonstarter' }, effect: { kind: 'gold', amount: 60 },
        outcome: 'The tooth comes free. The wheelwright was keeping his salvage fund underneath it.' },
    ],
  },
  {
    id: 'rare-veiled-wilds-the-turnleaf-compass', title: 'The Turnleaf Compass', rarity: 'Rare', since,
    region: 'Veiled Wilds', art: 'forest',
    description: 'Its needle follows the current, even uphill.',
    choices: [
      { label: 'Point It Upstream', detail: 'The underside of the leaf feels the current.',
        cost: { kind: 'gold', amount: 40 }, effect: { kind: 'drawOrder', max: 2 },
        outcome: 'The leaf stops unfolding. Its veins line up in the order you marked.' },
      { label: 'Set It Adrift', detail: 'Let the channel carry what it came for.',
        effect: { kind: 'heal', amount: 10 },
        outcome: 'The leaf drifts away. Behind it, the path eases off into a sheltered bend.' },
    ],
  },
  {
    id: 'rare-threefold-reach-the-pot-moves-second', title: 'The Pot Moves Second', rarity: 'Rare', since,
    region: 'Threefold Reach', art: 'cathedral',
    description: 'The urn taps the bench after the other two knocks. Then it does it again.',
    choices: [
      { label: 'Mark a Place in Line', detail: 'Even the urn has been waiting.',
        cost: { kind: 'gold', amount: 50 }, effect: { kind: 'drawOrder', max: 1, offered: 3 },
        outcome: 'The urn taps once. It waits for you to go ahead.' },
    ],
  },
  {
    id: 'rare-twin-eclipse-range-the-black-sun-compass', title: 'The Black Sun Compass', rarity: 'Rare', since,
    region: 'Twin Eclipse Range', art: 'summit',
    description: 'The needle points to the dark part of the sun.',
    choices: [
      { label: 'Key the Needle to the Pass', detail: 'Hold it steady until the dark comes round.',
        cost: { kind: 'gold', amount: 30 }, effect: { kind: 'drawOrder', max: 3 },
        outcome: 'The needle settles. Its shadow passes over your marks in order.' },
      { label: 'Pry Out the Bearings', detail: 'The fine metal is less stubborn than the needle.',
        effect: { kind: 'gold', amount: 55 },
        outcome: 'The needle stops. A porter has left a standing price for good bearings.' },
    ],
  },
  {
    id: 'rare-global-a-page-out-of-order', title: 'A Page Out of Order', rarity: 'Rare', since, outsideFinale: true,
    art: 'ruins',
    description: 'The pages shuffle as if someone is reading from the other side.',
    choices: [
      { label: 'Pin the first page', detail: 'The pin will have to go through both sides.',
        cost: { kind: 'gold', amount: 45 }, effect: { kind: 'drawOrder', max: 1, offered: 3 },
        outcome: 'The unseen reader turns another page. The one you pinned stays where it is.' },
      { label: 'Take the loose cover', detail: 'The cover is ready to come off without the pages.',
        effect: { kind: 'gold', amount: 50 },
        outcome: 'You lift the cover by its corners. Old coins spill out between the boards.' },
    ],
  },
] as const satisfies readonly StoryCurio[];
