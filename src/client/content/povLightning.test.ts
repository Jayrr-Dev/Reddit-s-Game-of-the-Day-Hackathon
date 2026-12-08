import assert from 'node:assert/strict';
import { test } from 'node:test';
import { povLightningIntensity, povLightningKind, povLightningTracks } from './povLightning.ts';

test('only real lightning damage, Shock gain, and damaging bursts qualify', () => {
  const base = { kind: 'hit', amount: 12, hpLossFraction: .12, source: 'magic', element: 'lightning' } as const;
  assert.equal(povLightningKind(base), 'hit');
  assert.equal(povLightningKind({ ...base, amount: 0 }), undefined);
  assert.equal(povLightningKind({ ...base, hpLossFraction: 0 }), undefined);
  assert.equal(povLightningKind({ ...base, isParry: true }), undefined);
  assert.equal(povLightningKind({ ...base, kind: 'miss' }), undefined);
  assert.equal(povLightningKind({ ...base, tick: 'burn' }), undefined);
  assert.equal(povLightningKind({ ...base, kind: 'shock' }), 'shock');
  assert.equal(povLightningKind({ ...base, kind: 'shockBurst' }), 'burst');
  assert.equal(povLightningKind({ ...base, kind: 'shockBurst', amount: 0 }), undefined);
});

test('lost HP scales brightness, width, and pulse density, while Shock-only contact stays faint', () => {
  const quiet = povLightningIntensity(0);
  const light = povLightningIntensity(.04);
  const heavy = povLightningIntensity(.23);
  assert.ok(quiet.peak < light.peak && light.peak < heavy.peak);
  assert.ok(quiet.width < light.width && light.width < heavy.width);
  assert.ok(quiet.haze < light.haze && light.haze < heavy.haze);
  assert.ok(povLightningTracks(81, quiet.depth).length < povLightningTracks(81, heavy.depth).length);
  assert.deepEqual(povLightningIntensity(.32), povLightningIntensity(.99));
});

test('every core and branch stays within 14% of the perimeter', () => {
  for (const amount of [0, .03, .15, .5]) {
    const tracks = povLightningTracks(81, povLightningIntensity(amount).depth);
    assert.ok(tracks.length >= 8);
    for (const track of tracks) {
      assert.ok(track.forks.length > 0);
      for (const path of [track.path, ...track.forks]) {
        for (const [, x, y] of path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)) {
          const nx = Number(x) / 1000, ny = Number(y) / 650;
          assert.ok(Math.min(nx, 1 - nx, ny, 1 - ny) >= 0);
          assert.ok(Math.min(nx, 1 - nx, ny, 1 - ny) <= .14);
        }
      }
    }
  }
});
