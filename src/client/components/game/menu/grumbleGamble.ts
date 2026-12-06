export const GRUMBLE_MACHINES = [
  { kind: 'wheel', name: 'Wheel of Fortune', price: 10 },
  { kind: 'reels', name: 'Three-Reel Slot Machine', price: 10 },
  { kind: 'card-reels', name: 'Card Slot Machine', price: 10 },
  { kind: 'card-grid', name: '3×3 Card Slot Machine', price: 20 },
] as const;
export type GrumbleMachine = typeof GRUMBLE_MACHINES[number];
export const GRUMBLE_START_COINS = 100;

export type GrumbleVisit = { machine: GrumbleMachine; coins: number; nextPrice: number; spins: number };

export function beginGrumbleVisit(machine: GrumbleMachine): GrumbleVisit {
  return { machine, coins: GRUMBLE_START_COINS, nextPrice: machine.kind === 'card-grid' ? machine.price : 0, spins: 0 };
}

export function buyGrumbleSpin(visit: GrumbleVisit): GrumbleVisit | undefined {
  const { coins, nextPrice, machine, spins } = visit;
  if (coins < nextPrice) return;
  return { machine, coins: coins - nextPrice, spins: spins + 1,
    nextPrice: nextPrice === 0 ? machine.price : Math.ceil(nextPrice * 1.5) };
}
