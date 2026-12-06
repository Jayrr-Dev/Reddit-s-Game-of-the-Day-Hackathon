import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun, isRunAction, makeTownWish, sinCurioGold, townWellId, type RunState } from './run.ts';

const game = (map: string): RunState => {
  const site = { name: map, map, kind: 'field' as const, flavour: '' };
  return { ...createRun('town-well-test'), hellGiftGold: 100,
    area: { site, stop: { kind: 'horde', heroIds: [], site }, battle: 0, wave: 0, battles: [] },
    phase: { kind: 'area-camp', explored: 0 } };
};

void test('a town has a well without a random roll, and a throw cannot be replayed twice', () => {
  for (const map of ['Village', 'Snowbound Hamlet', 'Village Green']) {
    const run = game(map);
    const key = townWellId(run)!;
    assert.ok(key);
    const wished = makeTownWish(run, 30);
    assert.equal(wished.sinCurioSpent, 30);
    assert.equal(sinCurioGold(wished), 70 + (wished.townWellGold ?? 0));
    assert.ok(wished.townWellVisits?.[key]);
    assert.equal(makeTownWish(wished, 10), wished);
    assert.deepEqual(makeTownWish(run, 30), wished);
  }
});

void test('the well does not spend gold away from a town or on invalid and unaffordable offers', () => {
  const road = game('Old Aqueduct');
  const poor = { ...game('Village'), hellGiftGold: 9 };
  assert.equal(makeTownWish(road, 30), road);
  assert.equal(makeTownWish(poor, 10), poor);
  assert.equal(isRunAction({type:'townWish', amount:0}), false);
  assert.equal(isRunAction({type:'townWish', amount:30}), true);
});
