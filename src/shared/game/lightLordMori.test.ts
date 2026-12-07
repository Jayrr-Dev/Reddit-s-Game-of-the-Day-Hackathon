import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellsOf, isImmovable, legalTargets } from './battlefield.ts';
import { endTurnSteps } from './combat.ts';
import { CHAMPION_IDS, ELITE_IDS, getHero, GRUNT_IDS } from './heroes.ts';
import { createSandboxWith, SANDBOX_SCENARIOS } from './sandbox.ts';

const scenario = SANDBOX_SCENARIOS.find(({ id }) => id === 'lightLordMori')!;

void test('Light Lord Mori starts behind a complete line of Elite Knights', () => {
  const fight = createSandboxWith(19, scenario.heroIds, scenario.startsInPlace);
  const [boss, ...line] = fight.heroes;
  assert.deepEqual([boss!.heroId, boss!.row, boss!.col], ['lightLordMori', 'back', 1]);
  // Single-cell units (Conquest v142): three Knights fill the Frontline's three columns.
  assert.ok(line.every(({ row }) => row === 'front'));
  assert.deepEqual(line.map(({ col }) => col).sort(), [0, 1, 2]);
  const [mori, ...knights] = fight.heroes;
  assert.equal(getHero(mori!.heroId).name, 'Light Lord Mori');
  assert.equal(getHero(mori!.heroId).tier, 'boss');
  assert.equal(isImmovable(mori!), false);
  assert.ok(knights.every(({ heroId }) => getHero(heroId).tier === 'elite'));
  assert.deepEqual(knights.flatMap(cellsOf).map(({ col }) => col).sort(), [0, 0.5, 1, 1.5, 2, 2.5]);
  assert.deepEqual(legalTargets(fight.heroes, 'front', 'melee'), knights);
  assert.ok(![...GRUNT_IDS, ...ELITE_IDS, ...CHAMPION_IDS].includes('lightLordMori'));
});

void test('Light Lord Mori shields and protects each Knight on the opening turn', () => {
  const fight = createSandboxWith(19, scenario.heroIds, scenario.startsInPlace);
  const opener = endTurnSteps(fight).find(({ move }) => move?.name === 'Benediction');
  assert.ok(opener);
  for (const knight of opener.state.heroes.slice(1)) {
    assert.equal(knight.guard, 8);
    assert.equal(knight.statuses.protection, 1);
  }
});