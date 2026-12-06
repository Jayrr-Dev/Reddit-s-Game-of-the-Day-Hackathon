import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CardId } from './cards.ts';
import { startCombat } from './combat.ts';
import { STORY_POLISH_CONQUEST_VERSION } from './conquestAreas.ts';
import { createEndless, ENDLESS_BATTLE_VERSION, isEndlessBattleVersion } from './endless.ts';
import { createRun, runReducer, type RunState } from './run.ts';

void test('a consumed quest Apple leaves the victory deck while the other copy survives', () => {
  const deck: CardId[] = ['goldenApple', 'goldenApple', 'manaDart'];
  const base = createRun('2026-12-04', undefined, 0, 0, [], undefined, 1, undefined, false, STORY_POLISH_CONQUEST_VERSION);
  const fresh = startCombat({ hp: 30, maxHp: 66, deck, heroIds: ['squire'], seed: 23, might: 1, albumUtilitySlots: { 1: 4 } });
  const combat = { ...fresh, usesSpent: { goldenApple: 2 } };
  const initial: RunState = { ...base, deck, phase: { kind: 'combat', combat: { ...combat, heroes: combat.heroes.map(hero => ({ ...hero, hp: 1 })) }, stop: { kind: 'horde', heroIds: ['squire'] } } };
  const appleIndex = combat.copies!.hand.indexOf(1);
  assert.ok(appleIndex >= 0);
  const played = runReducer(initial, { type: 'playCard', handIndex: appleIndex, targetUid: -1 });
  assert.equal(played.phase.kind, 'combat');
  assert.deepEqual(played.phase.combat.copies?.destroyed, [1]);
  assert.deepEqual(played.phase.combat.consumedAlbumUtilitySlots, [4]);
  const won = runReducer(played, { type: 'playCard', handIndex: played.phase.combat.hand.indexOf('manaDart'), targetUid: combat.heroes[0]!.uid });
  assert.equal(won.phase.kind, 'reward');
  assert.deepEqual(won.deck, ['goldenApple', 'manaDart']);
});

void test('new Daily combat gets the current polish rules and v5 remains replayable', () => {
  assert.equal(isEndlessBattleVersion(5), true);
  const latest = createEndless('2026-12-04', ['healingPotion'], ENDLESS_BATTLE_VERSION);
  const old = createEndless('2026-12-04', ['healingPotion'], 5);
  assert.equal(latest.phase.kind, 'combat');
  assert.equal(old.phase.kind, 'combat');
  assert.equal(latest.phase.combat.player.legacyStoryPolish, undefined);
  assert.equal(old.phase.combat.player.legacyStoryPolish, true);
});
