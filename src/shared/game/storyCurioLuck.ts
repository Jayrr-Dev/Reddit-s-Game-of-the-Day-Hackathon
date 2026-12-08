import { CURIO_LUCK_CONQUEST_VERSION as since } from './conquestAreas.ts';
import type { StoryCurio } from './storyCurios.ts';
import type { CurioRisk } from './storyCurioRisk.ts';

export const LOCKKEEPERS_COIN_ID = 'curio-the-lockkeepers-coin';
export const PALE_DEALERS_WHEEL_ID = 'rare-global-pale-dealers-wheel';
export const CURIO_COIN_FACES = ['Heads', 'Tails'] as const;
export const CURIO_WHEEL_LABELS = ['75 Gold', 'Rare card', 'Lose HP'] as const;
export const THREE_CUPS_ID = 'curio-three-cups-and-a-pearl';
export const CUPS_STAKE = 20;
export const CUPS_PRIZE = 60;
export const CUP_NAMES = ['Left', 'Middle', 'Right'] as const;
const STAKE = 15;
const PRIZE = 30;

const coinChoice = (call: 0 | 1) => ({
  label: 'Flip: ' + CURIO_COIN_FACES[call],
  detail: '50% chance to receive ' + PRIZE + ' Gold total. Miss and lose the stake.',
  cost: { kind: 'gold', amount: STAKE },
  outcome: 'The coin lands with a click.',
  effect: { kind: 'curioRisk', visual: 'coin',
    outcomes: CURIO_COIN_FACES.map((face, index) => ({
      weight: 1, narration: face + (index === call ? '. You called it.' : '. The lockkeeper takes the stake.'),
      result: index === call ? { kind: 'gold', amount: PRIZE } : { kind: 'none' },
    })) } satisfies CurioRisk,
} as const);

export const LOCKKEEPERS_COIN = {
  id: LOCKKEEPERS_COIN_ID, title: "The Lockkeeper's Coin", rarity: 'Uncommon', since,
  art: 'bridge', outsideFinale: true,
  description: 'The lockkeeper spins a worn coin across the rail. One face bears a crown; the other has a star.',
  choices: [coinChoice(0), coinChoice(1)],
} satisfies StoryCurio;

export const THREE_CUPS = {
  id: THREE_CUPS_ID, title: 'Three Cups and a Pearl', rarity: 'Uncommon', since,
  art: 'roadside', outsideFinale: true,
  description: 'A peddler sets three brass cups on a crate. A marble rolls out of his sleeve and stops between them.',
  choices: CUP_NAMES.map(name => ({
    label: name + ' Cup', detail: 'Find the ball to receive ' + CUPS_PRIZE + ' Gold total.',
    effect: { kind: 'cupPick' as const },
    outcome: 'The peddler lifts the cup.',
  })) as [StoryCurio['choices'][0], StoryCurio['choices'][0], StoryCurio['choices'][0]],
} satisfies StoryCurio;

type CupSwap = readonly [number, number];
export const CUP_SHUFFLES: readonly (readonly CupSwap[])[] = [
  [[1, 2], [0, 1], [0, 2], [1, 2]],
  [[0, 1], [1, 2], [0, 2], [1, 2]],
  [[0, 1], [1, 2], [0, 1], [1, 2]],
];

/** Each row lists the physical cups left to right. Cup 1 starts over the ball. */
export function cupShuffleFrames(destination: number): readonly (readonly number[])[] {
  const order = [0, 1, 2];
  const frames: number[][] = [[...order]];
  for (const [a, b] of CUP_SHUFFLES[destination] ?? []) {
    [order[a], order[b]] = [order[b]!, order[a]!];
    frames.push([...order]);
  }
  return frames;
}
