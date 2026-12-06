import assert from 'node:assert/strict';
import test from 'node:test';
import { startCombat, finishPlayerTurn, startPlayerTurn, forecastEnemyDamage, endTurn } from './combat.ts';
import { BOSS_DROP_CHANCE, rollBossEquipment, signatureDropFor } from './bossEquipment.ts';
import { createRun } from './run.ts';
import { goldRewardFor } from './gold.ts';
import { pandoraTrade, readPandoraEvent, type PandoraRunEffect } from './pandora.ts';
import { buildSecretBattles } from './secretEncounters.ts';
import { hashSeed, nextInt } from './rng.ts';

const deck = Array.from({ length: 12 }, () => 'backhand' as const);
const fight = (pandoraEffect?: PandoraRunEffect) => startCombat({
  hp: 250, maxHp: 250, seed: 123, deck, heroIds: ['squire'], might: 4,
  ...(pandoraEffect && { pandoraEffect }),
});

void test('Relic Fever boosts the signature drop threshold, not duplicates, and increases actual incoming attack damage', () => {
  const battle = buildSecretBattles(0).at(-1)!;
  const item = signatureDropFor(battle)!;
  const threshold = BOSS_DROP_CHANCE.secret + 15 - 5;
  const actualDrops = Array.from({ length: 400 }, (_, i) => {
    const seed = hashSeed('relic:' + i);
    assert.equal(rollBossEquipment(battle, seed, [item], 5, 15), undefined);
    const actual = rollBossEquipment(battle, seed, [], 5, 15);
    assert.equal(actual, nextInt(seed, 100)[0] < threshold ? item : undefined);
    return actual;
  });
  assert.ok(actualDrops.includes(item));
  const state = fight();
  const normal = { ...state, heroes: state.heroes.map(hero => ({ ...hero, row: 'front' as const })) };
  const cursed = { ...normal, pandoraEffect: 'relic-fever' as const };
  const base = forecastEnemyDamage(normal).damage;
  assert.ok(base > 0);
  assert.equal(forecastEnemyDamage(cursed).damage, Math.round(base * 1.2));
  assert.equal(endTurn(cursed).player.hp, cursed.player.hp - forecastEnemyDamage(cursed).damage);
});

void test('Gilded Shackles changes battle Gold and banking without reducing Energy generation', () => {
  const base = goldRewardFor('shackles', 2, 'horde');
  assert.equal(goldRewardFor('shackles', 2, 'horde', 'gilded-shackles'), Math.floor(base * 1.5));
  const ordinary = fight();
  const cursed = fight('gilded-shackles');
  assert.equal(ordinary.energy, cursed.energy);
  assert.ok(finishPlayerTurn(ordinary).reserve > 0);
  assert.equal(finishPlayerTurn(cursed).reserve, 0);
  assert.equal(startPlayerTurn(finishPlayerTurn(cursed)).energy, cursed.energy);
});

void test('Reckless Opening trades one opening card for two Energy once per battle and works as a saved effect', () => {
  const ordinary = fight();
  const cursed = fight('reckless-opening');
  assert.equal(cursed.energy, ordinary.energy + 2);
  assert.equal(cursed.hand.length, ordinary.hand.length - 1);
  const next = startPlayerTurn(finishPlayerTurn({ ...cursed, energy: 0 }));
  assert.equal(next.energy, ordinary.energy);
  assert.equal(next.hand.length, ordinary.hand.length);
  for (const effect of ['relic-fever', 'gilded-shackles', 'reckless-opening'] as const) {
    assert.deepEqual(readPandoraEvent({ kind: 'run', effect }), { kind: 'run', effect });
    assert.equal(createRun('test', undefined, 0, 0, [], effect).pandoraEffect, effect);
    assert.ok(Object.keys(pandoraTrade(effect)).length > 0);
  }
});
