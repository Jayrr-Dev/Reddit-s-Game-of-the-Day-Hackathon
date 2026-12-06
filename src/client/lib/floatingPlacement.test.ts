import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeMeasuredFloating } from './floatingPlacement.ts';

const viewport = { left: 0, top: 0, right: 375, bottom: 640 };
const trigger = (top: number, left = 150) => ({ top, bottom: top + 20, left, width: 70 });

void test('a tall combat tooltip flips below even above the old fixed threshold', () => {
  const placement = placeMeasuredFloating(trigger(160), 200, 182, viewport);
  assert.equal(placement.isAbove, false);
  assert.equal(placement.top, 186);
  assert.equal(placement.left + placement.arrowLeft, 185);
});

void test('a tooltip still prefers above when both sides fit', () => {
  const placement = placeMeasuredFloating(trigger(340), 200, 125, viewport);
  assert.equal(placement.isAbove, true);
  assert.equal(placement.top, 209);
});

void test('oversized content uses the roomier side and is capped within the visual viewport', () => {
  const inset = { left: 28, top: 30, right: 300, bottom: 350 };
  const placement = placeMeasuredFloating(trigger(158, 28), 200, 420, inset);
  assert.equal(placement.isAbove, false);
  assert.equal(placement.top, 184);
  assert.equal(placement.top + placement.maxHeight, 342);
  assert.equal(placement.left, 36);
  assert.equal(placement.left + placement.arrowLeft, 63);
});

void test('oversized content near the bottom is clamped above', () => {
  const placement = placeMeasuredFloating(trigger(460), 200, 700, viewport);
  assert.equal(placement.isAbove, true);
  assert.equal(placement.top, 8);
  assert.equal(placement.maxHeight, 446);
});
