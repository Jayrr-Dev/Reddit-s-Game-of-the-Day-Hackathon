import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { uiClickMix } from './uiClickMix.ts';

void test('click volume varies below the original gain ceiling', () => {
  const soft = uiClickMix(.65, false, 0);
  const loud = uiClickMix(.65, false, 1);
  assert.ok(soft.gain < uiClickMix(.65, false, .5).gain);
  assert.equal(loud.gain, .65);
  assert.equal(soft.rate, 1);
});

void test('dismissal clicks use the same gain and a deeper pitch', () => {
  const normal = uiClickMix(.65, false, .5);
  const close = uiClickMix(.65, true, .5);
  assert.equal(close.gain, normal.gain);
  assert.equal(close.rate, .82);
});
