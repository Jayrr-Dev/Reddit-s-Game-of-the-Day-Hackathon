import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeClear } from './hellGiftPlacement.ts';

const bounds = { left: 0, top: 0, right: 1000, bottom: 720 };
const reward = { left: 700, top: 200, right: 975, bottom: 640 };

void test('a well-placed speech box keeps its art anchor', () => {
  const preferred = { left: 300, top: 250, right: 560, bottom: 320 };
  const { left, top, overlap } = placeClear(preferred, bounds, [reward]);
  assert.deepEqual({ left, top, overlap }, { left: 300, top: 250, overlap: 0 });
});

void test('speech adjusts to measured edges of the whole reward panel', () => {
  const preferred = { left: 540, top: 280, right: 780, bottom: 380 };
  const { left, top, overlap } = placeClear(preferred, bounds, [reward]);
  assert.deepEqual({ left, top, overlap }, { left: 452, top: 280, overlap: 0 });
});

void test('a wide tooltip can go above a reward list rather than covering it', () => {
  const mobile = { left: 8, top: 0, right: 422, bottom: 850 };
  const list = { left: 18, top: 430, right: 412, bottom: 770 };
  const preferred = { left: 140, top: 450, right: 500, bottom: 600 };
  const { left, top, overlap } = placeClear(preferred, mobile, [list]);
  assert.deepEqual({ left, top, overlap }, { left: 62, top: 272, overlap: 0 });
});
