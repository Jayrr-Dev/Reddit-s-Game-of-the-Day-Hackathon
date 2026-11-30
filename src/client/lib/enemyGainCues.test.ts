import assert from 'node:assert/strict';
import test from 'node:test';
import { startCombat } from '../../shared/game/combat.ts';
import { enemyGainCues } from './enemyGainCues.ts';

const [squire] = startCombat({
  hp: 60, maxHp: 60, deck: ['backhand'], heroIds: ['squire'], seed: 7,
}).heroes;

void test('enemy Guard and major buffs use independent cues', () => {
  assert.ok(squire);
  const guarded = { ...squire, guard: squire.guard + 5 };
  const protectedUnit = { ...guarded, statuses: { ...guarded.statuses, protection: 1 } };
  assert.deepEqual(enemyGainCues([squire], [guarded]), { guard: true, major: false });
  assert.deepEqual(enemyGainCues([guarded], [protectedUnit]), { guard: false, major: true });
  assert.deepEqual(enemyGainCues([squire], [protectedUnit]), { guard: true, major: true });
  assert.deepEqual(enemyGainCues([protectedUnit], [squire]), { guard: false, major: false });
  assert.deepEqual(enemyGainCues([], [protectedUnit]), { guard: false, major: false });
});

void test('Mikhael’s Ascension does not layer the major buff cue over takeoff', () => {
  const mikhael = startCombat({
    hp: 60, maxHp: 60, deck: ['backhand'], heroIds: ['archangelMikhael'], seed: 7,
  }).heroes[0];
  assert.ok(mikhael);
  const ascended = { ...mikhael, statuses: { ...mikhael.statuses, aloft: 1, protection: 2 } };
  assert.deepEqual(enemyGainCues([mikhael], [ascended]), { guard: false, major: false });
  const warded = { ...ascended, statuses: { ...ascended.statuses, aloft: 0 } };
  assert.deepEqual(enemyGainCues([mikhael], [warded]), { guard: false, major: true });
});
