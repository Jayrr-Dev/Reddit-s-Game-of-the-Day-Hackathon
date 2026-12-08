import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, playCard, startCombat } from './combat.ts';
import { addStatus, takeHit } from './combatant.ts';
import { decksetPoolOf } from './decksetCatalog.ts';
import { describeCard } from './describe.ts';
import { retaliationOnHit } from './retaliation.ts';

const fight = (hero: 'archer' | 'squire') => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: [hero], might: 1, seed: 6 });
  return { ...state, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 100, maxHp: 100 })) };
};

void test('Reflect spends one charge per enemy volley, not per hit; Thorns returns 3 per hit', () => {
  const state = fight('archer');
  const baseline = endTurn(state);
  const hero = state.heroes[0]!;
  const buffed = { ...state, player: addStatus(addStatus(state.player, 'reflect', 2), 'thorns', 3) };
  const next = endTurn(buffed);
  assert.equal(next.player.hp, baseline.player.hp);
  assert.equal(next.player.statuses.reflect, 1);
  assert.equal(next.player.statuses.thorns, 3);
  assert.equal(hero.hp - next.heroes[0]!.hp, Math.round((state.player.hp - next.player.hp) / 2) + 3 * 3);
});

void test('a hero can return a whole villain combo with one charge without a retaliation loop', () => {
  const state = fight('squire');
  const hero = addStatus(addStatus({ ...state.heroes[0]!, hp: 100, maxHp: 100 }, 'reflect', 1), 'thorns', 3);
  const setup = { ...state, heroes: [hero], hand: ['flurry'] as const, energy: 3 };
  const result = playCard({ ...setup, hand: [...setup.hand], player: addStatus(state.player, 'thorns', 3) }, 0, hero.uid);
  assert.equal(hero.hp - result.heroes[0]!.hp, 9);
  assert.equal(result.heroes[0]!.statuses.reflect, 0);
  assert.equal(state.player.hp - result.player.hp, 5 + 9);
});

void test('Guard damage triggers retaliation; a prevented hit spends no charge', () => {
  const state = fight('squire');
  const shielded = { ...addStatus(state.player, 'reflect', 1), guard: 6 };
  const guarded = retaliationOnHit(shielded, takeHit(shielded, 5, 'melee'));
  assert.equal(guarded.defender.hp, shielded.hp);
  assert.equal(guarded.damage, 3);
  const invulnerable = addStatus(shielded, 'invincible', 1);
  const blocked = retaliationOnHit(invulnerable, takeHit(invulnerable, 5, 'melee'));
  assert.equal(blocked.damage, 0);
  assert.equal(blocked.defender.statuses.reflect, 1);
});

void test('Guard Deckset offers both retaliation cards with their printed values', () => {
  const cards = decksetPoolOf('guardSet');
  assert.ok(cards.includes('mirrorWard') && cards.includes('thornMail'));
  assert.ok(describeCard('mirrorWard').includes('Reflect 1'));
  assert.ok(describeCard('thornMail').includes('Thorns 3'));
  const state = fight('squire');
  const buffed = playCard(playCard({ ...state, hand: ['mirrorWard', 'thornMail'], energy: 3 }, 0, -1), 0, -1);
  assert.equal(buffed.player.statuses.reflect, 1);
  assert.equal(buffed.player.statuses.thorns, 3);
});
