import assert from 'node:assert/strict';
import test from 'node:test';
import { drawPandoraEvent, PANDORA_CURSE_POOL_CHANCE, PANDORA_BLESSING_POOL_CHANCE, PANDORA_EVENT_TICKETS } from './pandora.ts';
import { HEX_BOX, REALM_APPLE, RESPEC_ITEM, SHOP_APPLE } from './items.ts';
import { appleAtVictory, BATTLE_DROP_BASE_PERCENT, BATTLE_DROP_STEP_PERCENT, BATTLE_DROP_WEIGHTS, battleDropChance, itemAtVictory, victoryItemDrops, victoryItemReceipts, bonusXpFromVictoryScore, GOLD_RANGES, goldFromVictoryScore, goldRewardFor, scoreForVictory } from './gold.ts';

void test('a displayed Realm Apple uses the same account receipt on every replay', () => {
  const victory = { stop: 3, encounter: 'elite', battle: 1 } as const;
  const runId = Array.from({ length: 1000 }, (_, i) => 'realm-' + i)
    .find(id => itemAtVictory(id, victory.stop, victory.encounter, victory.battle) === REALM_APPLE);
  assert.ok(runId);
  const expected = [{ id: runId + ':3:1', item: REALM_APPLE }];
  assert.deepEqual(victoryItemReceipts(runId, [victory]), expected);
  assert.deepEqual(victoryItemReceipts(runId, [victory, { stop: 4, encounter: 'champion' }]), expected);
});

void test('original Apple receipts keep their seeds and never turn into new loot', () => {
  const victories = Array.from({ length: 60 }, (_, stop) => ({ stop, encounter: stop % 3 === 0 ? 'champion' : 'elite', battle: stop % 2 + 1 } as const));
  const runId = 'legacy-receipt-seeds';
  const old = victoryItemReceipts(runId, victories, false);
  assert.ok(old.length > 0);
  assert.ok(old.every(({ item }) => item === SHOP_APPLE || item === REALM_APPLE));
  assert.deepEqual(old, victories.flatMap(({ stop, encounter, battle }) => {
    const item = appleAtVictory(runId, stop, encounter, battle);
    return item ? [{ id: `${runId}:${stop}:${battle}`, item }] : [];
  }));
  assert.deepEqual(victoryItemReceipts(runId, victories, false), old);
});

void test('Horde and Elite wins drop items on a rising chance that averages about 15%', () => {
  // Each dry win raises the chance by one step; a drop resets it to the base.
  assert.equal(battleDropChance(0), BATTLE_DROP_BASE_PERCENT);
  assert.equal(battleDropChance(2), BATTLE_DROP_BASE_PERCENT + 2 * BATTLE_DROP_STEP_PERCENT);
  assert.equal(BATTLE_DROP_WEIGHTS[HEX_BOX], BATTLE_DROP_WEIGHTS[REALM_APPLE]);
  const counts = new Map<string, number>();
  let wins = 0;
  for (let run = 0; run < 400; run++) {
    const victories = Array.from({ length: 60 }, (_, stop) => ({ stop, encounter: stop % 2 ? 'horde' : 'elite' } as const));
    const drops = victoryItemDrops('drop-' + run, victories);
    let misses = 0;
    drops.forEach((item, index) => {
      const victory = victories[index]!;
      assert.equal(item, itemAtVictory('drop-' + run, victory.stop, victory.encounter, undefined, misses));
      misses = item ? 0 : misses + 1;
      counts.set(item ?? 'nothing', (counts.get(item ?? 'nothing') ?? 0) + 1);
    });
    wins += drops.length;
  }
  const dropRate = (1 - (counts.get('nothing') ?? 0) / wins) * 100;
  assert.ok(Math.abs(dropRate - 15) < 0.8, 'drop rate ' + dropRate + '%');
  const totalWeight = Object.values(BATTLE_DROP_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
  const dropped = wins - (counts.get('nothing') ?? 0);
  for (const item of [REALM_APPLE, SHOP_APPLE, HEX_BOX, RESPEC_ITEM] as const) {
    const share = ((counts.get(item) ?? 0) / dropped) * 100;
    assert.ok(Math.abs(share - (BATTLE_DROP_WEIGHTS[item] / totalWeight) * 100) < 4, item + ' share ' + share + '%');
  }
});

void test('Champion wins skip the drop roll and do not raise the chance', () => {
  const champion = { stop: 5, encounter: 'champion' } as const;
  assert.ok(Array.from({ length: 500 }, (_, i) => itemAtVictory('drop-' + i, 5, 'champion')).every(item => item === undefined));
  const horde = { stop: 6, encounter: 'horde' } as const;
  for (let i = 0; i < 200; i++)
    assert.deepEqual(victoryItemDrops('c-' + i, [champion, horde]), [undefined, itemAtVictory('c-' + i, 6, 'horde')]);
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
