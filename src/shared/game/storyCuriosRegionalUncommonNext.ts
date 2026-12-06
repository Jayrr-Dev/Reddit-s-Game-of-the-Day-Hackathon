import { NEXT_REGIONAL_CURIOS_CONQUEST_VERSION } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';

// --- REGIONAL UNCOMMON SLATE ---
export const REGIONAL_UNCOMMON_NEXT_CURIOS = [
  {
    id: 'uncommon-threefold-reach-the-third-witness',
    title: 'The Third Witness',
    region: 'Threefold Reach',
    rarity: 'Uncommon',
    art: 'cathedral',
    description: 'Three chairs wait in recess. Only two cast the shadows of chairs.',
    since: NEXT_REGIONAL_CURIOS_CONQUEST_VERSION,
    choices: [
      {
        label: 'Swear on the Honest Chair',
        detail: '',
        outcome: 'You speak. The chair sits still. The tightness in your ribs eases.',
        effect: { kind: 'heal', amount: 10 },
      },
      {
        label: 'Let the Lying Chair Testify',
        detail: '',
        outcome: 'The shadow takes the stand. A clerk’s tray slides out with the witness expenses.',
        effect: { kind: 'gold', amount: 27 },
      },
    ],
  },
  {
    id: 'uncommon-threefold-reach-a-bench-for-the-unnamed',
    title: 'A Bench for the Unnamed',
    region: 'Threefold Reach',
    rarity: 'Uncommon',
    art: 'cathedral',
    description: 'The bench is worn in the middle, where people sit when there is nowhere else.',
    since: NEXT_REGIONAL_CURIOS_CONQUEST_VERSION,
    choices: [
      {
        label: 'Sit in the Middle',
        detail: '',
        outcome: 'You sit where the oak has worn smooth. No one comes to ask your name.',
        effect: { kind: 'heal', amount: 13 },
      },
      {
        label: 'Check Under the Bench',
        detail: '',
        outcome: 'An overdue expenses pouch hangs from a nail under the bench.',
        effect: { kind: 'gold', amount: 19 },
      },
    ],
  },
  {
    id: 'uncommon-astral-highlands-wool-on-the-north-wind',
    title: 'Wool on the North Wind',
    region: 'Astral Highlands',
    rarity: 'Uncommon',
    art: 'starfall',
    description: 'The wool snagged on the gate smells like a hearth, though the stone house is cold.',
    since: NEXT_REGIONAL_CURIOS_CONQUEST_VERSION,
    choices: [
      {
        label: 'Wind the Wool About Your Hands',
        detail: '',
        outcome: 'You wind the wool round your knuckles. The wind no longer bites.',
        effect: { kind: 'heal', amount: 13 },
      },
      {
        label: 'Search the Fold',
        detail: '',
        outcome: 'A forgotten purse lies against the wall, dry beneath a flat stone.',
        effect: { kind: 'gold', amount: 18 },
      },
    ],
  },
] satisfies readonly StoryCurio[];
