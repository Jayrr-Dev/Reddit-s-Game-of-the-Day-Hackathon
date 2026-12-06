import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEMOR_ASHFALL_LAND_MS, KEMOR_MOVES } from '../../shared/game/kemor.ts';
import { bossMoveCue } from './bossMoveCues.ts';

void test('Ashfall plays the supplied dive cue first and a distinct blade impact on landing', () => {
  assert.equal(bossMoveCue('kemor', KEMOR_MOVES.land, 'start')?.sound, 'kemorAshfallDive');
  assert.equal(bossMoveCue('kemor', KEMOR_MOVES.land, 'charge'), undefined);
  const impact = bossMoveCue('kemor', KEMOR_MOVES.land, 'impact');
  assert.equal(impact?.sound, 'bladeHit');
  assert.equal(impact?.impactDelayMs, KEMOR_ASHFALL_LAND_MS);
  assert.equal(bossMoveCue('kemor', KEMOR_MOVES.swipe, 'impact'), undefined);
});

void test('Ruthless Sun release sound timing matches the throw pose at every power', async () => {
  const { ruthlessSunThrowMs, RUTHLESS_SUN_THROW_POSE_MS, RUTHLESS_SUN_REVEAL_MS, RUTHLESS_SUN_WINDUP_MS } = await import('../../shared/game/kemor.ts');
  assert.equal(ruthlessSunThrowMs(1), RUTHLESS_SUN_THROW_POSE_MS);
  assert.equal(ruthlessSunThrowMs(2), RUTHLESS_SUN_THROW_POSE_MS);
  assert.equal(ruthlessSunThrowMs(3), RUTHLESS_SUN_REVEAL_MS + RUTHLESS_SUN_THROW_POSE_MS);
  assert.ok(RUTHLESS_SUN_THROW_POSE_MS < RUTHLESS_SUN_WINDUP_MS);
});
