import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_CURSES, WORLD_CURSE_TYPES, WORLD_CURSE_WEIGHTS, worldCurseAt, worldCurseFor } from './worldCurses.ts';
import { drawPandoraEvent, PANDORA_EVENT_TICKETS, readPandoraEvent } from './pandora.ts';
import { assignPandoraEffect, quoteShopPurchase, readShopWallet, shopOffers } from './ringShop.ts';
import { startCombat, startPlayerTurn, removeFallen } from './combat.ts';
import { applyBurn, afflictionDamage, attackDamage, combatantBonuses, guardAmount, loseHp, poisonTick, addStatus } from './combatant.ts';
import { createRun } from './run.ts';
import { goldRewardFor } from './gold.ts';
import type { CardId } from './cards.ts';
import type { PandoraRunEffect } from './pandora.ts';

const runId = 'd45964e8-4729-4f63-ad79-e2286afa4f30';
const first = (pandoraEffect?: PandoraRunEffect, previous?: ReturnType<typeof startCombat>) =>
  startCombat({ hp: 50, maxHp: 50, heroIds: ['squire'], might: 1, seed: 7,
    deck: Array<CardId>(24).fill('backhand'), ...(pandoraEffect && { pandoraEffect }), worldCursePreviousWave: previous });

void test('32 unique World Curses and seals follow the four family designs and weights', () => {
  const counts = { Conquest: [3, 1], War: [2, 2], Famine: [1, 2], Death: [1, 3] };
  assert.equal(new Set(WORLD_CURSES.map(curse => curse.id)).size, 32);
  assert.equal(new Set(WORLD_CURSES.map(curse => curse.glyph)).size, 32);
  const wins = Array.from({length: 100}, (_, ticket) => Array.from({length: 8}, (_, index) => worldCurseAt(ticket, index))).flat();
  for (const family of WORLD_CURSE_TYPES) {
    const entries = WORLD_CURSES.filter(curse => curse.family === family);
    assert.equal(entries.length, 8);
    for (const curse of entries) {
      assert.deepEqual([curse.benefits.length, curse.drawbacks.length], counts[family]);
      assert.equal(wins.filter(id => id === curse.id).length, WORLD_CURSE_WEIGHTS[family]);
    }
  }
});

void test('World Curses only replace legacy run curses and each survives a stored box receipt', () => {
  for (let roll = 0; roll < PANDORA_EVENT_TICKETS; roll++) {
    const normal = drawPandoraEvent(roll, 300);
    const withCurse = drawPandoraEvent(roll, 300, 1, { pool: 0, family: 99, slot: 7 });
    if (roll >= 20 && roll < 30) assert.deepEqual(withCurse, { kind: 'run', effect: 'the-bonehammer-curse' });
    else assert.deepEqual(withCurse, normal);
    assert.deepEqual(drawPandoraEvent(roll, 300, 1, { pool: 1, family: 0, slot: 0 }), normal);
  }
  for (const curse of WORLD_CURSES) {
    const reward = { kind: 'run', effect: curse.id };
    assert.deepEqual(readPandoraEvent(JSON.parse(JSON.stringify(reward))), reward);
    const wallet = readShopWallet(JSON.stringify({items:{},boxes:{},events:{'2026-12-03:mystery-box-5':reward}}));
    const bound = assignPandoraEffect(wallet, runId);
    assert.equal(bound?.effect, curse.id);
    assert.equal(assignPandoraEffect(bound!.wallet, runId), undefined);
  }
});

void test('Metatron’s real box can roll all 32 and the distribution follows the configured order', () => {
  const day = '2026-12-03';
  const box = shopOffers(day, true)[4]!;
  const wallet = readShopWallet();
  const taken = new Set<string>();
  const totals: Record<string, number> = {};
  for (let index = 0; index < 24000; index++) {
    const quote = quoteShopPurchase(500, wallet, box, day, 'world-sample-' + index);
    if (quote.status !== 'buy' || !('reward' in quote) || quote.reward?.kind !== 'run') continue;
    const curse = worldCurseFor(quote.reward.effect);
    if (!curse) continue;
    taken.add(curse.id);
    totals[curse.family] = (totals[curse.family] ?? 0) + 1;
  }
  assert.equal(taken.size, 32);
  const total = Object.values(totals).reduce((sum, count) => sum + count, 0);
  for (const family of WORLD_CURSE_TYPES) assert.ok(Math.abs(totals[family]! / total - WORLD_CURSE_WEIGHTS[family] / 100) < .05);
});

void test('opening penalties and bonuses neither recur on turn two nor on a wave reset', () => {
  const plain = first();
  const blessed = first('curse-of-the-crown');
  const hoarder = first('the-hoarders-hex');
  assert.equal(blessed.energy, plain.energy + 1);
  assert.equal(blessed.hand.length, plain.hand.length + 1);
  assert.equal(hoarder.energy, plain.energy - 1);
  assert.equal(hoarder.hand.length, plain.hand.length - 1);
  assert.equal(combatantBonuses(hoarder.player).retainEnergy, combatantBonuses(plain.player).retainEnergy + 2);
  assert.equal(startPlayerTurn(blessed).energy, startPlayerTurn(plain).energy);
  assert.equal(blessed.drawPile.length - startPlayerTurn({ ...blessed, hand: [] }).drawPile.length,
    plain.drawPile.length - startPlayerTurn({ ...plain, hand: [] }).drawPile.length);
  const wave = first('curse-of-the-crown', blessed);
  assert.equal(wave.energy, plain.energy);
  assert.equal(wave.hand.length, plain.hand.length);
});

void test('World Curse health, earnings, Guard and affliction modifiers change real gameplay values', () => {
  const plain = createRun('world-curse-test');
  const tithe = createRun('world-curse-test', undefined, 0, 0, [], 'blood-tithe');
  assert.equal(tithe.maxHp, Math.round(plain.maxHp * .8));
  assert.equal(tithe.hp, tithe.maxHp);
  assert.equal(goldRewardFor('world', 0, 'horde', 'blood-tithe'), Math.floor(goldRewardFor('world', 0, 'horde') * 1.3));
  assert.equal(guardAmount(20, first('the-stonebread-curse').player), 28);
  const target = first().heroes[0]!;
  assert.equal(target.hp - applyBurn(target, 8, first('scorched-earth').player).hp, 10);
  assert.equal(afflictionDamage(20, first('the-hexbrands-vex').player, 0, 'hex'), 27);
  assert.equal(poisonTick(addStatus({ ...target, hp: 100 }, 'poison', 10), first('the-venom-shroud').player).hp, 84);
  assert.equal(attackDamage(20, first('siegebound-hex').player, 'melee', false, 1, 'blunt'), 24);
});

void test('Death curses spend first kill and survival once, and do not reset on the next wave', () => {
  const death = first('the-unburied');
  const survived = loseHp(death.player, death.player.hp + 20);
  assert.equal(survived.hp, 1);
  assert.equal(loseHp(survived, 1).hp, 0);
  assert.equal(loseHp(first('the-unburied', { ...death, player: survived }).player, 999).hp, 0);
  const hungry = first('grave-hunger');
  const fallen = { ...hungry, energy: 0, heroes: hungry.heroes.map(unit => ({ ...unit, hp: 0 })) };
  const paid = removeFallen(fallen);
  assert.equal(paid.energy, 2);
  const wave = first('grave-hunger', paid);
  assert.equal(removeFallen({ ...wave, energy: 0, heroes: fallen.heroes }).energy, 0);
});
