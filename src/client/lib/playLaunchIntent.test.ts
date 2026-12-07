import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLAY_INTENT_TTL_MS, decodePlayIntent, encodePlayIntent } from './playLaunchIntent.ts';

void test('a fresh intent round-trips and an expired one is dropped', () => {
  const raw = encodePlayIntent('daily', 1_000);
  assert.equal(decodePlayIntent(raw, 1_000), 'daily');
  assert.equal(decodePlayIntent(raw, 1_000 + PLAY_INTENT_TTL_MS + 1), undefined);
});

void test('malformed or unknown intents are ignored', () => {
  assert.equal(decodePlayIntent(null, 0), undefined);
  assert.equal(decodePlayIntent('nope', 0), undefined);
  assert.equal(decodePlayIntent(JSON.stringify({ intent: 'shop', expires: 9 }), 0), undefined);
});
