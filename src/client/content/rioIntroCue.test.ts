import assert from 'node:assert/strict';
import test from 'node:test';
import { RIO_INTRO_CROUCH_MS, RIO_INTRO_LAST_LINE_MS, RIO_INTRO_LANDING_MS, RIO_INTRO_SCREECH_HOLDS, RIO_INTRO_SCREECH_DURATION_MS, RIO_INTRO_SCREECH_MS, RIO_INTRO_VOICE_MS } from './rioIntroCue.ts';

test('Rio’s final line starts the grounded eight-pose screech after the landing recovery', () => {
  assert.equal(RIO_INTRO_SCREECH_MS, RIO_INTRO_VOICE_MS + RIO_INTRO_LAST_LINE_MS);
  assert.equal(RIO_INTRO_SCREECH_MS - RIO_INTRO_LANDING_MS, 310);
  assert.ok(RIO_INTRO_CROUCH_MS >= 70 && RIO_INTRO_CROUCH_MS <= 125);
  assert.ok(RIO_INTRO_SCREECH_MS - RIO_INTRO_LANDING_MS - RIO_INTRO_CROUCH_MS >= 180);
  assert.equal(RIO_INTRO_SCREECH_HOLDS.length, 8);
  assert.equal(RIO_INTRO_SCREECH_DURATION_MS, 520);
  assert.ok(RIO_INTRO_SCREECH_MS + RIO_INTRO_SCREECH_DURATION_MS < RIO_INTRO_VOICE_MS + 7800);
});
