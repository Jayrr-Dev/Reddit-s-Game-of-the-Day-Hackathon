import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from '../../shared/game/cards.ts';
import { fireContactPop, isAreaFireSpell, isBurnKill, isDirectFireHit, physicalImpactOf } from './combatFx.ts';

test('physical impacts distinguish sharp from blunt at contact', () => {
  assert.equal(physicalImpactOf({ source: 'melee', edge: 'sharp', amount: 10 }), 'weapon-impact');
  assert.equal(physicalImpactOf({ source: 'melee', edge: 'blunt', amount: 10 }), 'ground-slam');
});

void test('misses, blocks, ranged marks, magic and affliction ticks do not spawn melee impacts', () => {
  assert.equal(physicalImpactOf({ source: 'melee', edge: 'blunt', amount: 0 }), null);
  assert.equal(physicalImpactOf({ source: 'melee', tick: 'burn', amount: 4 }), null);
  assert.equal(physicalImpactOf({ source: 'range', amount: 10 }), null);
  assert.equal(physicalImpactOf({ source: 'magic', amount: 10 }), null);
  assert.equal(physicalImpactOf({ source: 'curse', amount: 10 }), null);
});

void test('direct Fire hits are distinct from other magic, misses and Burn ticks', () => {
  assert.equal(isDirectFireHit({ source: 'magic', element: 'fire', amount: 6 }), true);
  assert.equal(isDirectFireHit({ source: 'magic', element: 'fire', amount: 0 }), false);
  assert.equal(isDirectFireHit({ source: 'magic', element: 'fire', tick: 'burn', amount: 4 }), false);
  assert.equal(isDirectFireHit({ source: 'magic', element: 'ice', amount: 6 }), false);
  assert.equal(isDirectFireHit({ source: 'melee', element: 'fire', amount: 6 }), false);
});

void test('a Burn tick that kills leaves fire on the ground; other ticks and kills do not', () => {
  assert.equal(isBurnKill({ kind: 'hit', tick: 'burn', amount: 4, isKill: true }), true);
  assert.equal(isBurnKill({ kind: 'hit', tick: 'burn', amount: 4, isKill: false }), false);
  assert.equal(isBurnKill({ kind: 'hit', tick: 'poison', amount: 4, isKill: true }), false);
  assert.equal(isBurnKill({ kind: 'hit', source: 'melee', amount: 9, isKill: true }), false);
});

void test('a meteor uses the damage pop rather than the quiet Burn marker, including killing blows', () => {
  const marker = { kind: 'burn', isQuiet: true, amount: 15, blocked: 0 };
  const damage = { kind: 'hit', tick: 'burn', amount: 14, blocked: 0, isKill: true };
  const miss = { kind: 'miss', amount: 0, blocked: 0 };
  assert.equal(fireContactPop(null, [marker, damage], [], true), damage);
  assert.equal(fireContactPop(null, [marker], [], true), marker);
  assert.equal(fireContactPop(null, [], [miss], true), miss);
});

void test('only printed area Fire spells use meteor delivery', () => {
  assert.equal(isAreaFireSpell(getCard('cataclysm')), true);
  assert.equal(isAreaFireSpell(getCard('chaosBolt')), false);
  assert.equal(isAreaFireSpell(getCard('hexfire')), false);
  assert.equal(isAreaFireSpell(getCard('frostBolt')), false);
});
