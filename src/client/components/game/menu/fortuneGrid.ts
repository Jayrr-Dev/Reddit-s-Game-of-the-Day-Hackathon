import type { CardId } from '../../../../shared/game/cards.ts';

export const GRID_PRIZES = ['barbedTip', 'firstLightSigil', 'malaiseSpore', 'emberRune', 'crookedSight', 'crownEtching'] as const satisfies readonly CardId[];
export const GRID_STOP_TIMES = [5580, 6250, 6900] as const;
export const GRID_STRIP_FILL = 12;

export function fortuneGrid(choose: (column: number, row: number) => number): number[][] {
  return Array.from({ length: 3 }, (_, column) => Array.from({ length: 3 }, (_, row) => choose(column, row)));
}

/** Only three identical tiles in the middle row award the displayed card. */
export function fortuneGridPrize(board: readonly (readonly number[])[]): CardId | undefined {
  const center = board[0]?.[1];
  return center !== undefined && board.length === 3 && board.every(column => column[1] === center)
    ? GRID_PRIZES[center] : undefined;
}
