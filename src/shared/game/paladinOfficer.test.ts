import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getHero } from './heroes.ts';
import { movesForHeroPhase } from './heroPhases.ts';
import { createHeroUnit } from './combat.ts';
import { PALADIN_OFFICER_MOVES } from './paladinOfficer.ts';
import { powerLevelOf } from '../balance/unitPower.ts';

void test('the Paladin Officer fights with its holy kit only on runs that opted in', () => {
  const hero = getHero('valen');
  const legacy = { ...createHeroUnit('valen', 0, 1), row: 'front' as const, col: 0 };
  assert.equal(hero.name, 'Paladin');
  assert.deepEqual(movesForHeroPhase(legacy, hero).map(move => move.name), hero.moves.map(move => move.name));
  assert.deepEqual(movesForHeroPhase({ ...legacy, paladinKit: true }, hero).map(move => move.name),
    PALADIN_OFFICER_MOVES.map(move => move.name));
  // Other units ignore the flag.
  const holt = { ...createHeroUnit('holt', 0, 1), row: 'front' as const, col: 0 };
  assert.deepEqual(movesForHeroPhase({ ...holt, paladinKit: true }, getHero('holt')), movesForHeroPhase(holt, getHero('holt')));
});

void test('the Paladin kit keeps the Officer in its old power band', () => {
  const power = powerLevelOf('valen');
  assert.ok(power >= 100 && power <= 115, 'power ' + power);
});
