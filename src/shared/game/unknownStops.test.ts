import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UNKNOWN_STOP_PERCENT } from '../constants/unknownStops.ts';
import { isUnknownStop, UNKNOWN_STOPS_CONQUEST_VERSION } from './unknownStops.ts';

const seed = (version: number, attempt = 0) => ({ dailyKey: '2026-12-06', stop: 7, attempt, version });
const ids = Array.from({ length: 400 }, (_, index) => 'room-0-' + index);

void test('older runs never hide a stop', () => {
  assert.ok(ids.every(id => !isUnknownStop(seed(UNKNOWN_STOPS_CONQUEST_VERSION - 1), 'Old Road', { id, kind: 'curio' })));
});

void test('the roll is seeded, so a run hides the same stops on every render', () => {
  const roll = () => ids.map(id => isUnknownStop(seed(UNKNOWN_STOPS_CONQUEST_VERSION), 'Old Road', { id, kind: 'fight' }));
  assert.deepEqual(roll(), roll());
});

void test('each stop type hides at roughly its listed rate', () => {
  for (const kind of Object.keys(UNKNOWN_STOP_PERCENT) as (keyof typeof UNKNOWN_STOP_PERCENT)[]) {
    const hidden = ids.filter(id => isUnknownStop(seed(UNKNOWN_STOPS_CONQUEST_VERSION), 'Old Road', { id, kind })).length;
    const rate = hidden / ids.length * 100;
    assert.ok(Math.abs(rate - UNKNOWN_STOP_PERCENT[kind]) < 8, kind + ' hid ' + rate + '%');
  }
});

void test('an entered area (map rules capped below v86) still hides stops when the run itself is v86+', () => {
  const entered = { dailyKey: '2026-12-06', stop: 7, attempt: 0, version: 53, rulesVersion: UNKNOWN_STOPS_CONQUEST_VERSION };
  assert.ok(ids.some(id => isUnknownStop(entered, 'Old Road', { id, kind: 'curio' })));
});
