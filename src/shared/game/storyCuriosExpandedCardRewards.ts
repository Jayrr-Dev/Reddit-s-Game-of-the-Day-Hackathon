import { FILTERED_CURIO_REWARDS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

// Staged rows: use the integrated issuance version before registration.
export const EXPANDED_CARD_REWARD_CURIOS = [
  {
    id: "uncommon-veiled-wilds-husk-lantern",
    title: "Husk Lantern",
    region: "Veiled Wilds",
    rarity: "Uncommon",
    art: "forest",
    description: "Light slips through a seed’s ribs. Whatever grew there learned to leave quietly.",
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      {label: "Carry the Glow",detail: "Its light runs through the shell in narrow lines.",outcome: "The seed glows through your fingers. Even the distant shapes stand clear.",effect: {kind: "timedModifier",stat: "accuracy",percent: 10,duration: {kind: "fights",count: 1}}},
      {label: "Pull the Lantern Down",detail: "The offering post stands beneath it.",outcome: "You leave the offering. Something is folded inside the hollow seed.",cost: {kind: "gold",amount: 17},effect: {kind: "filteredCard",group: "uncommonMagic"}},
    ],
  },
  {
    id: "curio-astral-highlands-the-cartographer-looks-up",
    title: "The Cartographer Looks Up",
    region: "Astral Highlands",
    rarity: "Epic",
    art: "starfall",
    description: "",
    speaker: {"name":"Sera Vane","opening":"Hold it still. That star doesn’t usually move for anyone."},
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      {label: "Align the Lens",detail: "The lens asks for blood before it will focus.",outcome: "The star holds in the lens until you take the chart you chose.",cost: {kind: "hp",amount: 15},effect: {kind: "revealedCard",group: "ordinaryEpic",offerCount: 3}},
      {label: "Finish the Chart by Hand",detail: "The old quill is still sharp enough.",outcome: "You finish the chart by hand. The stillness loosens the ache in your wrist.",effect: {kind: "heal",amount: 16}},
    ],
  },
  {
    id: "curio-dawnfire-basin-the-last-shade",
    title: "The Last Shade",
    region: "Dawnfire Basin",
    rarity: "Rare",
    art: "dunes",
    description: "One strip of shade sits exactly where the sun should reach.",
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      {label: "Unlace the Guide’s Bundle",detail: "The bundle is tied with a guide’s knot.",outcome: "You undo the last knot and take the tool you chose.",cost: {kind: "gold",amount: 45},effect: {kind: "revealedCard",group: "finiteRareUtility",offerCount: 3}},
      {label: "Stretch the Awning",detail: "The canvas has one pull left in it.",outcome: "The awning blocks the heat. You sit until your pulse steadies.",effect: {kind: "heal",amount: 12}},
    ],
  },
  {
    id: "curio-twin-eclipse-range-the-mooncatchers-rung",
    title: "The Mooncatcher’s Rung",
    region: "Twin Eclipse Range",
    rarity: "Uncommon",
    art: "summit",
    description: "A ladder reaches just far enough to catch the cold.",
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      {label: "Oil the Cold Rung",detail: "The cold has stiffened the rung at its hinge.",outcome: "The hinge turns without complaint. From here, even the far ledge looks within reach.",effect: {kind: "timedModifier",stat: "rangedDamage",percent: 10,duration: {kind: "fights",count: 1}}},
      {label: "Take the Spare Oil",detail: "A spare bottle rests in a notch.",outcome: "You lift the sealed bottle out of its notch.",effect: {kind: "filteredCard",group: "commonPotion"}},
    ],
  },
  {
    id: "curio-global-a-knuckle-of-chalk",
    title: "A Knuckle of Chalk",
    outsideFinale: true,
    rarity: "Uncommon",
    art: "roadside",
    description: "The chalk leaves a shape even when held above the slate.",
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      {label: "Trace the shape",detail: "The chalk is making its mark without touching.",outcome: "You follow the shape. For a moment, the next mark is as clear as the one in front of you.",effect: {kind: "timedModifier",stat: "accuracy",percent: 10,duration: {kind: "fights",count: 1}}},
      {label: "Buy the unmarked slate",detail: "The slate is still blank on both sides.",outcome: "You pay for the slate and take the card you chose.",cost: {kind: "gold",amount: 22},effect: {kind: "revealedCard",group: "ordinaryUncommonToRare",offerCount: 2}},
    ],
  },
  {
    id: 'curio-threefold-reach-wax-without-witness',
    title: 'Wax Without Witness',
    region: 'Threefold Reach',
    rarity: 'Rare',
    art: 'roadside',
    description: "The clerk's bench is empty. The wax is still warm.",
    since: FILTERED_CURIO_REWARDS_CONQUEST_VERSION,
    choices: [
      { label: 'Press Your Own Seal', detail: 'The brass stamp sinks into the warm wax.',
        outcome: 'You lift the stamp. Your mark stays in the wax.',
        cost: { kind: 'gold', amount: 50 }, effect: { kind: 'revealedCard', group: 'ordinaryRare', offerCount: 3, classCompatible: true } },
      { label: 'Sweep the Bench', detail: 'Something catches on a loose board.',
        outcome: 'A purse drops from behind the bench.', effect: { kind: 'gold', amount: 50 } },
    ],
  },
] satisfies readonly StoryCurio[];
