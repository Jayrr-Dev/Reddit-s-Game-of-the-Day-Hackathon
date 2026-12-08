import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, playCard, startCombat, startPlayerTurn } from './combat.ts';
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

void test('Return to the Wound converts all 3 damage to Bleed per attempted hit', () => {
  const state = fight('archer');
  const card = 'returnToTheWound';
  assert.deepEqual(describeCard(card), ['Instinct II', 'Retaliate 3', '& Bleed']);
  const buffed = playCard({ ...state, hand: [card], energy: 3 }, 0, -1);
  assert.equal(buffed.player.statuses.instinct, 2);
  assert.equal(buffed.player.statuses.thorns, 0);
  assert.equal(buffed.player.statuses.retaliate, 3);
  const missed = retaliationOnHit(buffed.player, buffed.player);
  assert.equal(missed.damage, 0);
  assert.equal(missed.bleed, 3);
  assert.equal(missed.burn, 0);
  const next = endTurn(buffed);
  assert.equal(next.heroes[0]?.statuses.bleed, 9);
  assert.equal(next.heroes[0]?.hp, 100);
});

void test('Retaliate damages on a failed attempt but Thorns and its Bleed require a landed hit', () => {
  const state = fight('archer');
  const player = { ...state.player, bleedingThorns: true, statuses: { ...state.player.statuses, retaliate: 3, thorns: 3 } };
  const missed = retaliationOnHit(player, player);
  assert.equal(missed.damage, 3);
  assert.equal(missed.bleed, 0);
  const landed = retaliationOnHit(player, takeHit(player, 4, 'range'));
  assert.equal(landed.damage, 6);
  assert.equal(landed.bleed, 3);
  const protectedPlayer = addStatus(player, 'invincible', 1);
  const next = endTurn({ ...state, player: protectedPlayer });
  assert.equal(next.player.hp, 100);
  assert.equal(next.heroes[0]?.hp, 91, 'returns 3 on all three blocked shots');
  assert.equal(next.heroes[0]?.statuses.bleed, 0);
});

void test('The Burn modifier replaces direct damage on a blocked or missed attack', () => {
  const state = fight('archer');
  const warded = { ...addStatus(state.player, 'retaliate', 3), retaliateModifiers: [{ affliction: 'burn' as const, amount: 3 }] };
  const missed = retaliationOnHit(warded, warded);
  assert.equal(missed.burn, 3);
  assert.equal(missed.damage, 0);
  const blocked = endTurn({ ...state, player: addStatus(warded, 'invincible', 1) });
  assert.equal(blocked.player.hp, 100);
  assert.ok((blocked.heroes[0]?.burnDamageTaken ?? 0) >= 3);
});

void test('Burn, Bleed and ordinary retaliation share one buff without converting each other', () => {
  const battle = fight('archer');
  const mixed = { ...battle, player: addStatus(battle.player, 'retaliate', 2),
    energy: 6, hand: ['emberParry', 'returnToTheWound'] as const };
  const buffed = playCard(playCard({ ...mixed, hand: [...mixed.hand] }, 0, -1), 0, -1);
  assert.equal(buffed.player.statuses.retaliate, 8);
  const miss = retaliationOnHit(buffed.player, buffed.player);
  assert.deepEqual([miss.damage, miss.burn, miss.bleed], [2, 3, 3]);
  const opened = startPlayerTurn(buffed);
  const stillActive = retaliationOnHit(opened.player, opened.player);
  assert.deepEqual([stillActive.damage, stillActive.burn, stillActive.bleed], [2, 3, 3]);
  const expired = startPlayerTurn(opened);
  const afterExpiry = retaliationOnHit(expired.player, expired.player);
  assert.deepEqual([afterExpiry.damage, afterExpiry.burn, afterExpiry.bleed], [2, 0, 0]);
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

void test('Thorns returns damage on a Parried hit', () => {
  const state = fight('squire');
  const baseline = endTurn(state);
  const parrying = { ...state, player: addStatus(addStatus(state.player, 'thorns', 3), 'parry', 3) };
  const next = endTurn(parrying);
  assert.ok(next.player.parryBlocks! > 0);
  assert.equal(baseline.heroes[0]!.hp - next.heroes[0]!.hp, 3);
});
