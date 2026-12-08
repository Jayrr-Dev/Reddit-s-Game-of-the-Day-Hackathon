import assert from 'node:assert/strict';
import test from 'node:test';
import {
  artSoleOffsetShare,
  bodyHeightShare,
  calibratedHeightScale,
  heightInchesOf,
  REFERENCE_BODY_HEIGHT_SHARE,
  UNIT_HEIGHT_REFERENCE,
  unitHeightOf,
  unitHeightScaleOf,
} from './unitHeight.ts';

const padded = { canvasHeight: 768, crownY: 76, soleY: 726 };
const tight = { canvasWidth: 480, canvasHeight: 650, crownY: 0, soleY: 650 };

void test('feet and inches convert to a physical height without inventing a unit height', () => {
  assert.equal(heightInchesOf({ feet: 6, inches: 0 }), 72);
  assert.equal(heightInchesOf({ feet: 5, inches: 9.5 }), 69.5);
  assert.equal(heightInchesOf({ feet: 6, inches: 12 }), undefined);
  assert.equal(heightInchesOf({ feet: 0, inches: 0 }), undefined);
  assert.equal(heightInchesOf({ feet: -1, inches: 8 }), undefined);
  assert.equal(heightInchesOf({ feet: 1, inches: Number.NaN }), undefined);
});

void test('same-lane rendered body matches across assets with different intrinsic padding', () => {
  const height = { feet: 6, inches: 0 };
  for (const art of [padded, tight, UNIT_HEIGHT_REFERENCE.art]) {
    const body = calibratedHeightScale({ height, art }) * bodyHeightShare(art);
    assert.ok(Math.abs(body - REFERENCE_BODY_HEIGHT_SHARE) < 1e-12);
  }
  assert.equal(artSoleOffsetShare(padded), 42 / 768);
  assert.equal(artSoleOffsetShare(tight), 0);
});

void test('same-lane bodies preserve their height ratio independently of poses or padding', () => {
  const taller = calibratedHeightScale({ height: { feet: 6, inches: 6 }, art: padded }) * bodyHeightShare(padded);
  const shorter = calibratedHeightScale({ height: { feet: 5, inches: 6 }, art: tight }) * bodyHeightShare(tight);
  assert.ok(Math.abs(taller / shorter - 78 / 66) < 1e-12);
});

void test('unmeasured units and invalid calibration preserve current rendering', () => {
  assert.equal(unitHeightOf('grandGriffon'), undefined);
  assert.equal(unitHeightScaleOf('grandGriffon'), 1);
  assert.equal(unitHeightOf('kingsHandTyrell'), undefined);
  assert.equal(unitHeightScaleOf('kingsHandTyrell', 1.25), 1.25);
  const bad = { ...padded, crownY: 800 };
  assert.equal(bodyHeightShare(bad), 0);
  assert.equal(artSoleOffsetShare(bad), 0);
  assert.equal(calibratedHeightScale({ height: { feet: 6, inches: 0 }, art: bad }, 1.25), 1.25);
});