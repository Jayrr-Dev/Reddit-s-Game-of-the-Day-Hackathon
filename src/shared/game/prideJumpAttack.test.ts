import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hellGiftOffers, hellGiftSeed, pickHellHost } from './hellArtifacts.ts';
import { canOpenHexBox, createRun, isRunOnlyGiftCopy, runReducer } from './run.ts';
import type { ConquestVersion } from './conquestAreas.ts';

const jumpAttack = 'pride-jump-attack';

void test('Jump Attack is a seeded Pride artifact that supplies exactly two tagged Jump copies', () => {
  const baseline = createRun('pride-jump-test', undefined, 0, 0, [], undefined, 1, undefined, false, 15);
  const start = { ...baseline, conquestVersion: 21 as ConquestVersion, deck: [...baseline.deck, 'jump' as const] };
  const offer = (key: string, current: boolean) => hellGiftOffers(hellGiftSeed({ ...start, hellGiftKey: key }), [], start.deck, true, true, true, true, current);
  const keys = Array.from({ length: 1000 }, (_, i) => 'pride-attempt-' + i);
  const key = keys.find(k => offer(k, true).some(gift => gift.id === jumpAttack));
  assert.ok(key);
  assert.equal(pickHellHost(hellGiftSeed({ ...start, hellGiftKey: key })), 'pride');
  const visible = offer(key, true);
  assert.equal(visible.length, 3);
  const gift = visible.find(entry => entry.id === jumpAttack);
  assert.equal(gift?.effect, 'runCards');
  assert.match(gift?.detail ?? '', /2 copies of Jump.*run only/);
  assert.ok(!offer(key, false).some(gift => gift.id === jumpAttack));
  assert.deepEqual(visible.slice(1), offer(key, false).slice(1));
  const action = { type: 'chooseStop', option: 0, hellArtifact: jumpAttack } as const;
  const old = { ...start, hellGiftKey: key, conquestVersion: 15 as const };
  assert.equal(runReducer(old, action), old);
  const chosen = runReducer({ ...start, hellGiftKey: key }, action);
  assert.deepEqual(chosen.artifacts, [jumpAttack]);
  assert.deepEqual(chosen.deck.slice(-3), ['jump', 'jump', 'jump']);
  const normal = chosen.deck.length - 3;
  const fixture = { ...chosen, phase: baseline.phase };
  assert.equal(canOpenHexBox(fixture, normal), true);
  assert.equal(canOpenHexBox(fixture, normal + 1), false);
  assert.equal(canOpenHexBox(fixture, normal + 2), false);
  const sealed = runReducer(fixture, { type: 'sealHexBox', index: normal });
  assert.deepEqual(sealed.sealedHexCards, ['jump']);
  assert.deepEqual(sealed.deck.slice(-2), ['jump', 'jump']);
  assert.ok(isRunOnlyGiftCopy(sealed, normal) && isRunOnlyGiftCopy(sealed, normal + 1));
});
