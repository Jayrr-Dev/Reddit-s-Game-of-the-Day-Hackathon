import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyBurn, bleedOnAttack, burnTick, burstShock, createCombatant, hexBurst, invincibleImpactOf, loseHp, poisonTick, shatterFrost, takeDamage, takeHit } from './combatant.ts';

const warded = () => {
  const unit = createCombatant(50, 50);
  return { ...unit, guard: 3, statuses: { ...unit.statuses, invincible: 1, burn: 10, poison: 10, shock: 10, frost: 10, bleed: 10, hex: 10 } };
};

void test('Invincible blocks direct and piercing damage and every damaging affliction', () => {
  const target = warded();
  const hits = [
    takeHit(target, 20, 'melee'), takeHit(target, 20, 'range', true),
    takeDamage(target, 20), loseHp(target, 20),
    applyBurn(target, 10), burnTick(target), poisonTick(target),
    burstShock(target), shatterFrost(target), bleedOnAttack(target, 10), hexBurst(target),
  ];
  for (const blocked of hits) {
    assert.equal(blocked.hp, target.hp);
    assert.equal(blocked.guard, target.guard);
    assert.equal(blocked.damageTaken, target.damageTaken);
    assert.equal(blocked.afflictionGuardSoaked ?? 0, 0);
    assert.equal(blocked.statuses.invincible, 0);
    assert.equal(blocked.invincibleBlocks, 1);
  }
  assert.equal(hits[4]?.burnDamageTaken, 0);
  assert.equal(hits[5]?.burnDamageTaken, 0);
});

void test('Invincible distinguishes blocked hits, the last bubble breaking, and silent loss', () => {
  const ward = warded();
  const stacked = { ...ward, statuses: { ...ward.statuses, invincible: 2 } };
  const blocked = takeDamage(stacked, 20);
  const broken = takeDamage(blocked, 20);
  assert.equal(invincibleImpactOf(stacked, blocked), 'block');
  assert.equal(invincibleImpactOf(blocked, broken), 'break');
  assert.equal(invincibleImpactOf(ward, { ...ward, statuses: { ...ward.statuses, invincible: 0 } }), undefined);
  assert.equal(invincibleImpactOf(broken, takeDamage(broken, 20)), undefined);
});

void test('Invincible is not consumed by zero damage or an explicit HP payment', () => {
  const target = warded();
  assert.equal(takeDamage(target, 0).statuses.invincible, 1);
  const paid = loseHp(target, 5, true);
  assert.equal(paid.hp, 45);
  assert.equal(paid.statuses.invincible, 1);
});
