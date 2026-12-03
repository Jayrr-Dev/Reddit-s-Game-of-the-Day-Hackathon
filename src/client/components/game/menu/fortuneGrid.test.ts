import assert from 'node:assert/strict';
import test from 'node:test';
import { getCard } from '../../../../shared/game/cards.ts';
import { GRID_PRIZES, GRID_STOP_TIMES, fortuneGrid, fortuneGridPrize } from './fortuneGrid.ts';

void test('the gold middle row only pays a matching Rare or better Imbue', () => {
  for (const [index,card] of GRID_PRIZES.entries()) {
    const def = getCard(card);
    assert.equal(def.type, 'imbue');
    assert.ok(['rare', 'epic', 'legendary'].includes(def.rarity));
    assert.equal(fortuneGridPrize(fortuneGrid((column,row) => row === 1 ? index : column)), card);
  }
  assert.equal(fortuneGridPrize(fortuneGrid((column,row) => row === 1 ? column : 0)), undefined);
  assert.ok(GRID_STOP_TIMES[0] < GRID_STOP_TIMES[1] && GRID_STOP_TIMES[1] < GRID_STOP_TIMES[2]);
});
