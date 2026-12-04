import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mammothApproachOf, mammothMotionOf } from './mammothMotion.ts';

void test('Mammoth Rider raises its mace for buffs, charges before an advance, and swings on contact', () => {
  assert.equal(mammothMotionOf(null), undefined);
  assert.equal(mammothMotionOf({ style: 'support', moveName: 'Holy Shield' }), 'buff');
  assert.equal(mammothMotionOf({ style: 'support', moveName: 'Consecrate' }), 'buff');
  assert.equal(mammothMotionOf({ style: 'support', moveName: 'Judgment', mammothCharge: true }), 'charge');
  assert.equal(mammothMotionOf({ style: 'melee', moveName: 'Judgment' }), 'swing');
  assert.equal(mammothMotionOf({ style: 'support', moveName: 'Other' }), undefined);
});

void test('Mounted Judgment charges on an advance or free front-line momentum, but not while pinned', () => {
  const free = { row: 'front', statuses: { pin: 0 } };
  const pinned = { ...free, statuses: { pin: 1 } };
  assert.equal(mammothApproachOf({ ...free, row: 'back' }, free, true), true);
  assert.equal(mammothApproachOf(free, free, true), true);
  assert.equal(mammothApproachOf(free, free, false), false);
  assert.equal(mammothApproachOf(pinned, pinned, true), false);
});
