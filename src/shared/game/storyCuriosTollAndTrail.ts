import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import { RESPEC_ITEM } from './items.ts';
import type { StoryCurio } from './storyCurios.ts';

export const TOLL_AND_TRAIL_CURIOS: readonly StoryCurio[] = [
  {
    id: 'curio-the-mill-that-kept-count', title: 'The Mill That Kept Count', region: 'Gilded Lowlands', rarity: 'Epic', art: 'ruins', since,
    description: 'The millstones turn. The grain chute is empty.',
    choices: [
      { label: 'Break the Tithe Wheel', detail: 'Lay an attack card between the millstones.',
        destroyCopies: { count: 1, eligibility: 'attackRunOnly' }, effect: { kind: 'timedModifier', stat: 'directAttackDamage', percent: 25, duration: { kind: 'run' } },
        outcome: 'The wheel bites down and will not turn again. You carry away the strength it took to stop it.' },
      { label: 'Clear the Grain Chute', detail: '', effect: { kind: 'heal', amount: 20 }, outcome: 'Flour spills into the trough. For the first time since you arrived, the mill smells like bread.' },
    ],
  },
  {
    id: 'rare-glacier-march-the-couriers-last-knot', title: "The Courier's Last Knot", region: 'Glacier March', rarity: 'Rare', art: 'snow', since,
    description: 'A mitten-sized seal holds the whole crate shut.',
    choices: [
      { label: 'Cut the Inner Knot', detail: '', cost: { kind: 'gold', amount: 45 }, hideIfNoWorldItemRoom:true,
        effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 }, outcome: 'The seal splits. Snow falls out around a book wrapped in a courier’s scarf.' },
      { label: 'Unthread the Harness', detail: '', effect: { kind: 'timedModifier', stat: 'guardGained', percent: 15, duration: { kind: 'fights', count: 1 } }, outcome: 'The knots come free in the order they were tied. You remember which ones held.' },
    ],
  },
  {
    id: 'rare-glacier-march-rime-on-the-standard', title: 'Rime on the Standard', region: 'Glacier March', rarity: 'Rare', art: 'snow', since,
    description: 'It still stands where the others stopped.',
    choices: [
      { label: 'Plant It Upright', detail: '', effect: { kind: 'timedModifier', stat: 'meleeDamage', percent: 15, duration: { kind: 'fights', count: 1 } }, outcome: 'The pole sinks into the drift. You have to drive it with both hands before it will stand.' },
      { label: 'Wrap It Round Your Wrist', detail: 'The old oath is still in the cloth.', curseFamily: 'War', hideWithoutCurse: true, effect: { kind: 'gold', amount: 80 }, outcome: 'The hem unravels. Pay falls from the stitching, and the cloth tightens by itself.' },
    ],
  },
  {
    id: 'rare-dominion-escarpment-a-hoist-without-a-bell', title: 'A Hoist Without a Bell', region: 'Dominion Escarpment', rarity: 'Rare', art: 'highlands', since,
    description: 'A hoist rope creaks. The bell above it is cracked.',
    speaker: { name: 'Dorr Flintvein', opening: 'Bell’s dead. Rope isn’t. Put your weight where it counts.' },
    choices: [
      { label: 'Brace the Counterweight', detail: '', cost: { kind: 'hp', amount: 8 },
        effect: { kind: 'timedModifier', stat: 'guardGained', percent: 30, duration: { kind: 'fights', count: 1 } },
        outcome: 'The stone settles against your shoulder. Dorr studies your footing, then moves his own.' },
      { label: 'Buy the Spare Brake', detail: '', cost: { kind: 'gold', amount: 55 }, effect: { kind: 'revealedCard', group: 'finiteRareUtility', offerCount: 1 },
        outcome: 'Dorr takes the coins without counting them and slides the spare across to you.' },
    ],
  },
  {
    id: 'rare-twin-eclipse-range-the-fledglings-tax', title: 'The Fledgling’s Tax', region: 'Twin Eclipse Range', rarity: 'Rare', art: 'summit', since,
    description: 'A hatchling works at the buckle on Tovin’s feed bag.',
    speaker: { name: 'Tovin Ashwing', opening: 'It’s learned to open a buckle. Trouble is, it’s learned that before it’s learned to fly.' },
    choices: [
      { label: 'Buy Winter Feed', detail: '', cost: { kind: 'gold', amount: 30 }, effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 },
        outcome: 'Tovin tucks the coins away and presses a porter’s weathered book into your hands.' },
      { label: 'Claim the Patrol Bounty', detail: 'The patrol left its mark on the purse.', curseFamily: 'War', effect: { kind: 'gold', amount: 80 },
        outcome: 'Tovin stays beside the hatchling. You pull the marked purse loose without touching the nest.' },
    ],
  },
  {
    id: 'rare-global-the-unwept-candle', title: 'The Unwept Candle', rarity: 'Rare', art: 'cathedral', since, outsideFinale: true,
    description: 'Wax climbs the wick. The flame does not warm your fingers.',
    choices: [
      { label: 'Press in a Card', detail: '', destroyCopies: { count: 1, eligibility: 'eligible' }, effect: { kind: 'gold', amount: 60 },
        outcome: 'The wax swallows the card whole. Coins drop out of the saucer one by one.' },
      { label: 'Carry the Flame', detail: '', cost: { kind: 'hp', amount: 7 },
        effect: { kind: 'timedModifier', stat: 'outgoingDamage', percent: 20, duration: { kind: 'fights', count: 1 } },
        outcome: 'The flame feels cold until it settles between your fingers. Then it burns.' },
    ],
  },
  {
    id: 'rare-global-the-unbound-spine', title: 'The Unbound Spine', rarity: 'Rare', art: 'ruins', since, outsideFinale: true,
    description: 'It left a space for a title. Someone scraped it clean.',
    choices: [
      { label: 'Replace the Spine', detail: '', cost: { kind: 'gold', amount: 45 }, effect: { kind: 'worldItem', item: RESPEC_ITEM, quantity: 1 },
        outcome: 'The new binding pulls shut on its own. There is still no title.' },
      { label: 'Read the Loose Leaves', detail: '', cost: { kind: 'hp', amount: 8 }, effect: { kind: 'revealedCard', group: 'ordinaryRare', offerCount: 3 },
        outcome: 'The first page draws blood at the fold. The others release the leaf you chose.' },
    ],
  },
];
