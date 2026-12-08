import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHeroUnit } from '../../shared/game/combat.ts';
import { RIO_POSES, rioPoseOf, rioShouldHover } from './rioMotion.ts';

void test('authored Rio sprite poses map to live moves without overriding the idle or Twin Skies', () => {
  assert.equal(rioPoseOf(), undefined);
  assert.equal(rioPoseOf({ moveName: 'Twin Lightning' }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Twin Skies', rioCharge: { side: 'left', impact: false } }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Thunder Talons' }), 'talons');
  for (const moveName of ['Crossed Talon', 'Triple Slice']) {
    assert.equal(rioPoseOf({ moveName }), 'attack');
  }
  assert.equal(rioPoseOf({ moveName: 'Heavenly Drive', isCharging: true }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Heavenly Dive', isCharging: true }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Heavenly Drive' }), 'takeoff');
  assert.equal(rioPoseOf({ moveName: 'Heavenly Dive' }), 'charge');
  assert.equal(rioPoseOf({ moveName: 'Smite' }), 'smite');
  for (const frames of Object.values(RIO_POSES)) {
    assert.ok(frames.length > 1 && frames.length <= 9);
    assert.ok(frames.reduce<number>((total, duration) => total + duration, 0) <= 560);
  }
});

void test('Rio hovers only in his own Midline without changing real Aloft or cinematic poses', () => {
  const rio = createHeroUnit('grandGriffon', 1, 1);
  const midline = { ...rio, row: 'back' as const };
  assert.equal(rioShouldHover(midline), true);
  assert.equal(rioShouldHover({ ...midline, row: 'front' }), false);
  assert.equal(rioShouldHover({ ...midline, row: 'horizon' }), false);
  assert.equal(rioShouldHover({ ...midline, statuses: { ...midline.statuses, aloft: 3 } }), false);
  assert.equal(rioShouldHover(midline, true), false);
  assert.equal(rioShouldHover({ ...midline, heroId: 'squire' }), false);
});
