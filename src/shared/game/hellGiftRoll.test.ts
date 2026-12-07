import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { runHellGiftOffers } from './hellGiftRoll.ts';
import { createRun, isRunAction, runReducer } from './run.ts';

const start = createRun('hell-reroll-test', undefined, 0, 0, [], undefined, 1, undefined, false, LATEST_CONQUEST_VERSION, undefined, false, 0, [], false, false, 'reroll-key');
const ids = (rerolled: boolean) => runHellGiftOffers(start, rerolled).map(gift => gift.id);

void test('the one Hell reroll deals a different, stable set of gifts', () => {
  assert.equal(ids(true).length, ids(false).length);
  assert.notDeepEqual(ids(true), ids(false));
  assert.deepEqual(ids(true), ids(true));
});

void test('chooseStop only accepts a rerolled gift when the action says it was rerolled', () => {
  const onlyRerolled = ids(true).find(id => !ids(false).includes(id));
  assert.ok(onlyRerolled);
  const pick = { type: 'chooseStop', option: 0, hellArtifact: onlyRerolled } as const;
  assert.equal(runReducer(start, pick), start);
  assert.deepEqual(runReducer(start, { ...pick, hellReroll: true }).artifacts, [onlyRerolled]);
  assert.equal(isRunAction({ ...pick, hellReroll: true }), true);
  assert.equal(isRunAction({ ...pick, hellReroll: 2 }), false);
});
