import type { CardId } from './cards.ts';
import type { CurioDeckCopy } from './storyCurioDeckOperations.ts';

export function remapCurioDrawOrder(order: readonly CurioDeckCopy[], kept: readonly number[]) {
  const positions = new Map(kept.map((old, next) => [old, next] as const));
  return order.flatMap(({ index, card }) => {
    const next = positions.get(index);
    return next === undefined ? [] : [{ index: next, card }];
  });
}

/** Opening cards keep their own relative order; prioritised cards remain physical deck copies. */
export function orderCurioOpeningDraw(
  shuffled: number[], deck: readonly CardId[], startsInHand: (index: number) => boolean,
  selected: readonly CurioDeckCopy[] = [],
) {
  const opening = shuffled.filter(startsInHand);
  const priority = [...new Set(selected.flatMap(({ index, card }) =>
    deck[index] === card && !startsInHand(index) ? [index] : []))];
  if (!opening.length && !priority.length) return { order: shuffled, openingCount: 0 };
  const reserved = new Set([...opening, ...priority]);
  return { order: [...opening, ...priority, ...shuffled.filter(index => !reserved.has(index))], openingCount: opening.length };
}
