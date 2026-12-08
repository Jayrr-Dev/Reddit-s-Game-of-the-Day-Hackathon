import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RIO_POSES, rioPoseOf } from './rioMotion.ts';

void test('authored Rio sprite poses map to live moves without overriding the idle or Twin Skies', () => {
  assert.equal(rioPoseOf(), undefined);
  assert.equal(rioPoseOf({ moveName: 'Twin Lightning' }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Twin Skies', rioCharge: { side: 'left', impact: false } }), undefined);
  for (const moveName of ['Thunder Talons', 'Crossed Talon', 'Triple Slice']) {
    assert.equal(rioPoseOf({ moveName }), 'attack');
  }
  assert.equal(rioPoseOf({ moveName: 'Heavenly Drive', isCharging: true }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Heavenly Dive', isCharging: true }), undefined);
  assert.equal(rioPoseOf({ moveName: 'Heavenly Drive' }), 'takeoff');
  assert.equal(rioPoseOf({ moveName: 'Heavenly Dive' }), 'charge');
  assert.equal(rioPoseOf({ moveName: 'Smite' }), 'smite');
  for (const frames of Object.values(RIO_POSES)) {
    assert.ok(frames.length > 1 && frames.length <= 6);
    assert.ok(frames.reduce<number>((total, duration) => total + duration, 0) <= 560);
  }
});
