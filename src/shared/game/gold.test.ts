import assert from 'node:assert/strict';
import test from 'node:test';
import { drawPandoraEvent, PANDORA_CURSE_POOL_CHANCE, PANDORA_BLESSING_POOL_CHANCE, PANDORA_EVENT_TICKETS } from './pandora.ts';
import { HEX_BOX, REALM_APPLE, RESPEC_ITEM, SHOP_APPLE } from './items.ts';
import { BATTLE_DROP_PERCENT, itemAtVictory, victoryItemReceipts, bonusXpFromVictoryScore, GOLD_RANGES, goldFromVictoryScore, goldRewardFor, scoreForVictory } from './gold.ts';

void test('a displayed Realm Apple uses the same account receipt on every replay', () => {
  const victory = { stop: 3, encounter: 'elite', battle: 1 } as const;
  const runId = Array.from({ length: 1000 }, (_, i) => 'realm-' + i)
    .find(id => itemAtVictory(id, victory.stop, victory.encounter, victory.battle) === REALM_APPLE);
  assert.ok(runId);
  const expected = [{ id: runId + ':3:1', item: REALM_APPLE }];
  assert.deepEqual(victoryItemReceipts(runId, [victory]), expected);
  assert.deepEqual(victoryItemReceipts(runId, [victory, { stop: 4, encounter: 'champion' }]), expected);
});

void test('Story Horde and Elite wins drop Tomes of Regret and Hex Boxes at the listed odds', () => {
  // The listed odds must add up to a whole battle.
  const listed = Object.values(BATTLE_DROP_PERCENT).reduce((sum, percent) => sum + percent, 0);
  assert.equal(Math.round(listed * 1000) / 1000, 100);
  assert.equal(BATTLE_DROP_PERCENT[HEX_BOX], BATTLE_DROP_PERCENT[REALM_APPLE]);
  const battles = 20000;
  const counts = new Map<string, number>();
  for (let i = 0; i < battles; i++) {
    const item = itemAtVictory('drop-' + i, 3, i % 2 ? 'horde' : 'elite') ?? 'nothing';
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  for (const item of [REALM_APPLE, SHOP_APPLE, HEX_BOX, RESPEC_ITEM] as const) {
    const seen = ((counts.get(item) ?? 0) / battles) * 100;
    assert.ok(Math.abs(seen - BATTLE_DROP_PERCENT[item]) < 0.6, item + ' dropped ' + seen + '%');
  }
  // Champions still skip the roll, and the same battle always gives the same drop.
  assert.ok(Array.from({ length: 500 }, (_, i) => itemAtVictory('drop-' + i, 5, 'champion')).every(item => item === undefined));
  assert.equal(itemAtVictory('drop-7', 3, 'elite', 2), itemAtVictory('drop-7', 3, 'elite', 2));
});

void test('Gold rolls vary by run and stay within the encounter tier', () => {
  for (const kind of ['horde', 'elite', 'champion'] as const) {
    const [min, max] = GOLD_RANGES[kind];
    const rewards = Array.from({ length: 128 }, (_, i) => goldRewardFor('run-' + i, 3, kind));
    assert.equal(Math.min(...rewards), min);
    assert.equal(Math.max(...rewards), max);
    assert.equal(goldRewardFor('same', 3, kind), goldRewardFor('same', 3, kind));
    assert.ok(new Set(Array.from({ length: 64 }, (_, i) => goldRewardFor('same', i, kind))).size > 1);
  }
});

void test('Legacy wins retain their ten Gold and new records preserve their exact roll', () => {
  assert.equal([0, 2, 95, -10, -35, -105].map(goldFromVictoryScore).reduce((a, b) => a + b, 0), 180);
});

void test('new Pandora half-life rolls double every verified battle payout', () => {
  assert.deepEqual(drawPandoraEvent(PANDORA_EVENT_TICKETS - 1, 200), { kind: 'run', effect: 'half-life-double-gold' });
  for (const encounter of ['horde', 'elite', 'champion'] as const) {
    for (let stop = 1; stop <= 10; stop++) {
      const base = goldRewardFor('run', stop, encounter);
      assert.equal(goldRewardFor('run', stop, encounter, 'half-life-double-gold'), base * 2);
      assert.equal(goldRewardFor('run', stop, encounter, 'half-life'), base);
    }
  }
});

void test('Pandora has equally weighted 15% Curse and 15% Blessing pools', () => {
  assert.equal(PANDORA_CURSE_POOL_CHANCE, 15);
  assert.equal(PANDORA_BLESSING_POOL_CHANCE, 15);
  const outcomes = new Map<string, number>();
  for (let roll = 0; roll < PANDORA_EVENT_TICKETS; roll++) {
    const event = drawPandoraEvent(roll, 200);
    const key = event.kind === 'gold' ? String(event.change) : event.kind === 'run' ? event.effect : 'card';
    outcomes.set(key, (outcomes.get(key) ?? 0) + 1);
  }
  assert.deepEqual([...outcomes], [['180', 10], ['-60', 10], ['brittle-blood', 3], ['relic-fever', 3], ['gilded-shackles', 2], ['reckless-opening', 2], ['lasting-vigor', 15], ['half-life-double-gold', 15]]);
});
void test('larger battle rewards stack with Pandora without creating fake wins or XP on old records', () => {
  const normal = goldRewardFor('same', 4, 'champion', undefined, 1, 5);
  assert.equal(goldRewardFor('same', 4, 'champion', undefined, 1, 10), normal * 2);
  assert.equal(goldRewardFor('same', 4, 'champion', 'half-life-double-gold', 1, 15), normal * 6);
  const recorded = [7, -18, scoreForVictory(90, 5), scoreForVictory(192, 10), scoreForVictory(303, 15)];
  assert.deepEqual(recorded.map(goldFromVictoryScore), [10, 18, 90, 192, 303]);
  assert.deepEqual(recorded.map(bonusXpFromVictoryScore), [0, 0, 0, 100, 200]);
});
