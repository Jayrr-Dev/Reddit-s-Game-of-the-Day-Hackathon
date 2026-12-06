// The wheel and symbol slots share a six-symbol prize table.
export const FORTUNE_REWARDS = [
  { kind: 'gold', name: 'Gold', mark: '◉', color: '#60432e', amount: 30, wheelAmount: 5, fortune: 'The house counts its coins. A few fall on your side.' },
  { kind: 'gear', name: 'Gear', mark: '⛨', color: '#4e3a34', fortune: 'A clasp snaps shut. It seems to know your size.' },
  { kind: 'card', name: 'Rare card', mark: '▣', color: '#49354f', fortune: 'One card in the box is warm to the touch.' },
  { kind: 'curse', name: 'Curse', mark: '✧', color: '#512c3e', fortune: 'You hear the latch close. There was no door.' },
  { kind: 'world', name: 'World item', mark: '◇', color: '#3d4436', fortune: 'Something lost in another world turns up in your hand.' },
  { kind: 'hazard', name: 'Fang', mark: '◈', color: '#542e28', amount: 8, fortune: 'The cabinet bites the hand that feeds it.' },
] as const;
export type FortuneReward = typeof FORTUNE_REWARDS[number];
export const FORTUNE_PREVIEW_HP = 66;
export const FORTUNE_SECTOR = 360 / FORTUNE_REWARDS.length;

/** The fang is a slot hazard. The same wedge on the wheel is a blank. */
export function resolveFortuneSpin(mode: 'wheel' | 'reels', values: readonly number[]) {
  const [first, second, third] = values;
  if (first === undefined) return undefined;
  const index = mode === 'wheel' ? first : first === second || first === third ? first : second === third ? second : undefined;
  if (index === undefined) return undefined;
  const reward = FORTUNE_REWARDS[index];
  return mode === 'wheel' && reward?.kind === 'hazard' ? undefined : reward;
}

/** Cap the loss at the remaining preview HP. This never mutates a saved run. */
export function fortuneHealthAfter(hp: number, reward?: FortuneReward) {
  return reward?.kind === 'hazard' ? Math.max(0, hp - reward.amount) : hp;
}
