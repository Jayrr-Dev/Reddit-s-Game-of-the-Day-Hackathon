import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attackDamage } from './combatant.ts';
import { endTurn, playCard, startCombat } from './combat.ts';
import { FEATURES } from './features.ts';
import { empowerMomentum, grantMomentum, move } from './movement.ts';
import { hashSeed } from './rng.ts';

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
