import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

export const COMPOUND_RISK_CURIOS = [
  {
    id: 'rare-dominion-escarpment-the-one-honest-lever', title: 'The One Honest Lever', rarity: 'Rare', since,
    region: 'Dominion Escarpment', art: 'highlands',
    description: 'One handle has been polished by hands. The other shines all on its own.',
    choices: [
      {
        label: 'Pull the Brass Lever', detail: 'Something dry breathes back through the handle.',
        effect: { kind: 'curioRisk', outcomes: [
          { weight: 60, narration: 'A bucket rattles into view. Somebody has been hauling wages in it.', result: { kind: 'gold', amount: 80 } },
          { weight: 40, narration: 'The bucket is empty. Fine dust turns toward your hand against the wind.', result: { kind: 'curse', family: 'Famine' } },
        ] },
        outcome: 'The brass handle moves farther than it should.',
      },
      {
        label: 'Pull the Wooden Lever', detail: 'The handle is warm where people have touched it.',
        effect: { kind: 'heal', amount: 9 },
        outcome: 'A seat folds down beside the hoist. The crew left room for one more.',
      },
    ],
  },
  {
    id: 'rare-glacier-march-fish-under-glass', title: 'Fish Under Glass', rarity: 'Rare', since,
    region: 'Glacier March', siteName: 'Frozen Lake', art: 'snow',
    description: "The biggest fish hasn't moved since the first frost. Old blood marks the rim of the hole.",
    choices: [
      {
        label: 'Cast Through the Deep Hole', detail: 'The line may pull back harder than you do.',
        cost: { kind: 'gold', amount: 30 }, effect: { kind: 'curioRisk', outcomes: [
          { weight: 45, narration: 'The line comes up through the ice. Something heavy is tied where bait ought to be.', result: { kind: 'gold', amount: 100 } },
          { weight: 35, narration: 'The line comes back bare. Nothing rises to meet it.', result: { kind: 'none' } },
          { weight: 20, narration: 'The line snaps taut. The ice takes a little skin before you can let go.', result: { kind: 'loseHp', maxHpPercent: 8, nonlethal: true } },
        ] },
        outcome: 'The line vanishes into the blue.',
      },
      {
        label: 'Take the Shallow Line', detail: 'A small hook lies in the safest hole.',
        effect: { kind: 'timedModifier', stat: 'rangedDamage', percent: 15, duration: { kind: 'fights', count: 1 } },
        outcome: 'The shallow line teaches your hands how to hold steady at a distance.',
      },
    ],
  },
  {
    id: 'rare-world-summit-the-censer-without-a-chain', title: 'The Censer Without a Chain', rarity: 'Rare', since,
    region: 'World Summit', art: 'cathedral',
    description: 'The smoke hangs in place. Something is waiting for it to rise.',
    choices: [
      { label: 'Steady the Censer', detail: 'The bowl waits for a little fresh incense.',
        cost: { kind: 'gold', amount: 35 },
        effect: { kind: 'timedModifier', stat: 'healingReceived', percent: 15, duration: { kind: 'region' } },
        outcome: 'The smoke rises at last. What was tight in your chest loosens with it.' },
      { label: 'Cut the Smoke', detail: 'The column has an edge you could put a blade through.',
        curseFamily: 'Famine', effect: { kind: 'gold', amount: 95 },
        outcome: 'An offering falls out of the smoke. The rest of it follows you down the aisle.' },
    ],
  },
  {
    id: 'rare-dominion-escarpment-the-cold-slag-lottery', title: 'The Cold Slag Lottery', rarity: 'Rare', since,
    region: 'Dominion Escarpment', art: 'highlands',
    description: 'The castings never cooled the same way twice. Some of them still breathe.',
    choices: [
      { label: 'Crack a Live Casting', detail: 'One of the crucibles is still warm.',
        cost: { kind: 'gold', amount: 45 }, effect: { kind: 'curioRisk', outcomes: [
          { weight: 55, narration: 'The slag splits. Something intact has survived the casting.', result: { kind: 'card', group: 'ordinaryRare' } },
          { weight: 25, narration: 'The casting gives off a breath of clean heat. The knot under your ribs lets go.', result: { kind: 'heal', amount: 10 } },
          { weight: 20, narration: 'The crust cracks without a spark.', result: { kind: 'none' } },
        ] }, outcome: 'The crucible shifts in its cradle.' },
      { label: 'Sell the Cold Scrap', detail: 'The unused offcuts have gone cold.',
        effect: { kind: 'gold', amount: 50 }, outcome: 'Smithing tokens rattle between the offcuts.' },
    ],
  },
  {
    id: 'rare-global-pale-dealers-wheel', title: "Pale Dealer's Wheel", rarity: 'Rare', since, outsideFinale: true,
    art: 'roadside',
    description: 'The spokes keep moving after the wheel has stopped. The board reads: no stake returned.',
    choices: [
      { label: 'Turn the wheel', detail: 'Once it spins, the stake stays in the tray.',
        cost: { kind: 'gold', amount: 30 }, effect: { kind: 'curioRisk', outcomes: [
          { weight: 1, narration: 'The spokes settle. An old coin chute springs open.', result: { kind: 'gold', amount: 75 } },
          { weight: 1, narration: 'The last spoke points to a card. The empty stall waits for you to take it or walk on.', result: { kind: 'cardOffer', group: 'ordinaryRare' } },
          { weight: 1, narration: 'One spoke refuses to stop. A shard snaps off as you reach for the brake.', result: { kind: 'loseHp', maxHpPercent: 8 } },
        ] }, outcome: 'The spokes make one more turn.' },
      { label: 'Pocket the stray coin', detail: 'Leave the wheel stopped.',
        effect: { kind: 'gold', amount: 15 }, outcome: 'The coin hides a sleeve of smaller ones. You take them without touching the wheel.' },
    ],
  },
] as const satisfies readonly StoryCurio[];
