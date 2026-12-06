import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceHeroes, canHoldBackline, preferredRow } from './battlefield.ts';
import { plannedHeroMove, startCombat } from './combat.ts';
import { preferredPositionLabel } from './describe.ts';
import { hashSeed } from './rng.ts';
import { describeUnitStats, createSandboxWith } from './sandbox.ts';

const setup = { hp: 66, maxHp: 66, deck: [], might: 1 };
void test('eligible Midline archers choose one lasting home line at close to 50/50', () => {
  let mid = 0;
  for (let i = 0; i < 256; i++) {
    const input = { ...setup, seed: hashSeed('midline:' + i), heroIds: ['archer'] as const,
      formation: 'furthest' as const, regionalMoveRegion: 0 };
    const archer = startCombat(input).heroes[0]!;
    assert.equal(archer.row, 'horizon');
    assert.equal(archer.rangedHomeRow, startCombat(input).heroes[0]!.rangedHomeRow);
    assert.ok(plannedHeroMove(archer, [archer])?.move.effects.some(e => e.kind === 'attack'));
    const seated = advanceHeroes([archer]);
    assert.equal(seated[0]?.row, archer.rangedHomeRow);
    assert.equal(advanceHeroes(seated)[0]?.row, archer.rangedHomeRow);
    if (archer.rangedHomeRow === 'back') mid++;
  }
  assert.ok(mid >= 108 && mid <= 148, String(mid));
  assert.equal(preferredPositionLabel('archer', 0), 'Midline / Backline');
});

void test('the Longshot Musketeer always favors Backline, in combat and in training', () => {
  for (let i = 100; i < 150; i++) {
    const fight = startCombat({ ...setup, heroIds: ['dwarfMusketeer'], seed: i, formation: 'furthest', regionalMoveRegion: 4 });
    const musketeer = fight.heroes[0]!;
    assert.equal(musketeer.row, 'horizon');
    assert.equal(preferredRow(musketeer), 'horizon');
    assert.equal(advanceHeroes([musketeer])[0]?.row, 'horizon');
    const shot = plannedHeroMove(musketeer, fight.heroes)?.move.effects.find(e => e.kind === 'attack');
    assert.equal(shot?.longshot, true);
  }
  const trained = createSandboxWith(123, ['dwarfMusketeer'], true, 'all', undefined, undefined, undefined, undefined, undefined, undefined, 4);
  assert.equal(trained.heroes[0]?.row, 'horizon');
  assert.equal(describeUnitStats('dwarfMusketeer', undefined, 4).find(s => s.label === 'Preferred line')?.value, 'Backline');
  assert.equal(preferredPositionLabel('dwarfMusketeer'), 'Backline');
});

void test('Snipers skip the random roll; artillery, bosses and old runs keep their existing rows', () => {
  for (const id of ['dwarfCrossbow', 'dwarfCannon', 'holyKing', 'valen'] as const)
    assert.equal(canHoldBackline(id, 4), false);
  const classic = startCombat({ ...setup, heroIds: ['archer'], seed: 123 });
  assert.equal(classic.heroes[0]?.rangedHomeRow, undefined);
  assert.equal(preferredPositionLabel('dwarfCrossbow', 4), 'Backline');
});
