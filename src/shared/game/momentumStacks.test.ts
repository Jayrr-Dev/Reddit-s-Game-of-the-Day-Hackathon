import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attackDamage } from './combatant.ts';
import { endTurn, playCard, startCombat } from './combat.ts';
import { FEATURES } from './features.ts';
import { empowerMomentum, grantMomentum, move } from './movement.ts';
import { hashSeed } from './rng.ts';
import type { CardId } from './cards.ts';

FEATURES.threeRowField = true;
function fight(legacyChargeMomentum = false) {
  const start = startCombat({ hp: 66, maxHp: 66, heroIds: ['squire'],
    deck: ['jump', 'jump', 'jump', 'backhand'], seed: hashSeed('stacked-momentum'), might: 1, legacyChargeMomentum });
  return { ...start, energy: 10, heroes: [{ ...start.heroes[0]!, row: 'horizon' as const }] };
}
void test('two successful Charges get Momentum 2 with +75% on the next melee', () => {
  const first = move(fight(), 'charge');
  assert.equal(first.heroes[0]!.row, 'back');
  assert.equal(first.player.statuses.momentum, 1);
  assert.equal(attackDamage(20, first.player, 'melee'), 30);
  const second = move(first, 'charge');
  assert.equal(second.heroes[0]!.row, 'front');
  assert.equal(second.player.statuses.momentum, 2);
  assert.equal(second.player.stackedMomentum, 2);
  assert.equal(attackDamage(20, second.player, 'melee'), 35);
  assert.equal(attackDamage(20, second.player, 'magic'), 20);
  assert.equal(move(second, 'charge'), second);
  const spent = playCard({ ...second, hand: ['backhand'] }, 0, second.heroes[0]!.uid);
  assert.equal(spent.player.statuses.momentum, 0);
  assert.equal(spent.player.stackedMomentum, undefined);
});
void test('two Jumps reach the same 75% cap and the third does not stack', () => {
  const start = { ...fight(), hand: ['jump', 'jump', 'jump'] as const };
  const one = playCard({ ...start, hand: [...start.hand] }, 0, start.heroes[0]!.uid);
  const two = playCard(one, 0, one.heroes[0]!.uid);
  const three = playCard(two, 0, two.heroes[0]!.uid);
  assert.equal(one.player.statuses.momentum, 1);
  assert.equal(two.player.statuses.momentum, 2);
  assert.equal(three.player.statuses.momentum, 2);
  assert.equal(attackDamage(20, three.player, 'melee'), 35);
  assert.equal(endTurn(three).player.statuses.momentum, 0);
  assert.equal(endTurn(three).player.stackedMomentum, undefined);
});
void test('explicit Double Damage is not weakened, and issued old battles do not stack', () => {
  const base = grantMomentum(grantMomentum(fight()));
  const stronger = empowerMomentum(base);
  assert.equal(attackDamage(20, stronger.player, 'melee'), 40);
  assert.equal(grantMomentum(stronger), stronger);
  const old = move(move(fight(true), 'charge'), 'charge');
  assert.equal(old.player.statuses.momentum, 1);
  assert.equal(attackDamage(20, old.player, 'melee'), 30);
});

// --- PRINTED ORDER (Sam, 2026-12-06) ---
// Momentum printed under the damage is for the follow-up attack; printed above it, this card's own hit uses it.
void test('Momentum printed below the damage survives the card and powers the next melee', () => {
  const start = { ...fight(), heroes: [{ ...fight().heroes[0]!, row: 'front' as const, hp: 999, maxHp: 999 }], hand: ['knuckleRoll', 'backhand'] as const };
  const rolled = playCard({ ...start, hand: [...start.hand] }, 0, start.heroes[0]!.uid);
  assert.equal(rolled.player.statuses.momentum, 1);
  const hpBefore = rolled.heroes[0]!.hp;
  const followUp = playCard(rolled, 0, rolled.heroes[0]!.uid);
  assert.equal(followUp.player.statuses.momentum, 0);
  const plain = playCard({ ...start, hand: ['backhand'] }, 0, start.heroes[0]!.uid);
  assert.ok(hpBefore - followUp.heroes[0]!.hp > start.heroes[0]!.hp - plain.heroes[0]!.hp);
});

void test('Momentum held before Knuckle Roll boosts its hit, then it grants fresh Momentum', () => {
  const base = fight();
  const start = { ...base, heroes: [{ ...base.heroes[0]!, row: 'front' as const, hp: 999, maxHp: 999 }], hand: ['knuckleRoll'] as CardId[] };
  const plain = playCard(start, 0, start.heroes[0]!.uid);
  const primed = playCard(grantMomentum({ ...start, hand: ['knuckleRoll'] }), 0, start.heroes[0]!.uid);
  assert.ok(start.heroes[0]!.hp - primed.heroes[0]!.hp > start.heroes[0]!.hp - plain.heroes[0]!.hp);
  assert.equal(primed.player.statuses.momentum, 1);
});

// Gallows Reversal reads attack, Back Step, Charge (Sam, 2026-12-07): the Charge comes last,
// so its Momentum is left for the next melee instead of being spent by this card's hit.
void test('Gallows Reversal hits, Back Steps, then Charges back in and keeps the Momentum', () => {
  const base = fight();
  const start = { ...base, heroes: [{ ...base.heroes[0]!, row: 'front' as const, hp: 999, maxHp: 999 }], hand: ['gallowsReversal'] as CardId[] };
  const played = playCard(start, 0, start.heroes[0]!.uid);
  assert.equal(played.heroes[0]!.row, 'front');
  assert.equal(played.player.statuses.momentum, 1);
});
