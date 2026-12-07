import assert from 'node:assert/strict';
import test from 'node:test';
import { STORY_SUMMON_MOTION_IDS, storySummonMotionOf } from './storySummonMotion.ts';

void test('the five offensive story summons use windup and attack snapshots, not Guard cues', () => {
  for (const unit of STORY_SUMMON_MOTION_IDS.filter(unit => unit !== 'chapelSentinel' && unit !== 'kilnWitness')) {
    assert.deepEqual(storySummonMotionOf(unit, { windingUp: true, attack: 'older' }), { windup: true });
    assert.deepEqual(storySummonMotionOf(unit, { attack: '12:2' }), { windup: false, event: 'attack:12:2' });
    assert.deepEqual(storySummonMotionOf(unit, { ward: '12:ward-2', intercept: 4, kilnGuard: 1 }), { windup: false });
  }
});

void test('Chapel Sentinel uses its ward pulse once even if the same hit was intercepted', () => {
  assert.deepEqual(storySummonMotionOf('chapelSentinel', { ward: '5:ward-2', intercept: 4 }), { windup: false, event: 'ward:5:ward-2' });
  assert.deepEqual(storySummonMotionOf('chapelSentinel', { intercept: 4 }), { windup: false });
});

void test('Kiln Witness uses a real Guard gain or interception, never the offensive animation', () => {
  assert.deepEqual(storySummonMotionOf('kilnWitness', { kilnGuard: 1 }), { windup: false, event: 'guard:1' });
  assert.deepEqual(storySummonMotionOf('kilnWitness', { kilnGuard: 1, intercept: 14 }), { windup: false, event: 'intercept:14' });
  assert.deepEqual(storySummonMotionOf('kilnWitness', { attack: '7:2', windingUp: true }), { windup: false });
});

void test('pre-existing summon variants and frost figures retain their own visual path', () => {
  for (const unit of ['shadeclutch', 'iceGolem', 'iceBenny', 'rimeFamiliar'] as const) {
    assert.deepEqual(storySummonMotionOf(unit, { windingUp: true, attack: '17:1' }), { windup: false });
  }
});
