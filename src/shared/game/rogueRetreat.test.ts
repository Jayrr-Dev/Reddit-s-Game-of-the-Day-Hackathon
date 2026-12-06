import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startCombat, createHeroUnit, endTurn, endTurnSteps } from './combat.ts';
import { describeHeroMoveList } from './describe.ts';
import { getHero } from './heroes.ts';
import { regionalMovesOf } from './regionalHeroMoves.ts';
const rogues = [
  [0, 'rogue', 'Double Stab'], [0, 'seris', 'Dance of Blades'],
  [1, 'frostTrapper', 'Cold Steel'], [2, 'elfBladedancer', 'Twin Knives'],
  [3, 'penitentBlade', 'Penance'], [4, 'tunnelCutter', 'Tunnel Ambush'],
  [6, 'desertBlade', 'Searing Steel'], [8, 'angelAssassin', 'Dagger Cast'],
] as const;

void test('every rogue-family unit has one displayed attack-then-Backstep', () => {
  for (const [region, id, name] of rogues) {
    const definition = getHero(id);
    const choices = regionalMovesOf(id, definition, region).filter(move => move.effects.some(e => e.kind === 'retreatSelf'));
    assert.deepEqual(choices.map(m => m.name), [name]);
    assert.ok(choices[0]!.effects.slice(0, -1).some(e => e.kind === 'attack'));
    const intents = describeHeroMoveList(id, undefined, region).find(m => m.name === name)!.intents;
    assert.equal(intents.at(-1)?.kind, 'retreatSelf');
    assert.match(intents.at(-1)!.label, /Backstep 1/);
    assert.equal(regionalMovesOf(id, definition), definition.moves);
  }
});

const setup = { hp: 66, maxHp: 66, heroIds: ['rogue' as const], deck: [], might: 1, seed: 8, regionalMoveRegion: 0 };
void test('Rogue charges in, then lands its attack before moving and stays Midline', () => {
  const initial = startCombat(setup);
  const unit = { ...initial.heroes[0]!, row: 'back' as const };
  const spent = endTurn({ ...initial, heroes: [unit] });
  assert.equal(spent.heroes[0]?.row, 'front');
  const steps = endTurnSteps(spent);
  const strike = steps.findIndex(s => s.move?.name === 'Double Stab');
  assert.ok(strike > -1);
  assert.ok(steps[strike]!.state.player.hp < spent.player.hp);
  assert.equal(steps[strike]!.state.heroes[0]?.row, 'front');
  assert.equal(steps[strike+1]!.state.heroes[0]?.row, 'back');
  assert.equal(steps.at(-1)?.state.heroes[0]?.row, 'back');
});

void test('Pin and a full Midline stop the retreat without canceling the attack', () => {
  const initial = startCombat(setup);
  const unit = { ...initial.heroes[0]!, row: 'front' as const, col: 1, moveIndex: 1 };
  const pinned = endTurn({ ...initial, heroes: [{ ...unit, statuses: { ...unit.statuses, pin: 2 } }] });
  assert.ok(pinned.player.hp < initial.player.hp);
  assert.equal(pinned.heroes.find(h => h.uid === unit.uid)?.row, 'front');
  const dummies = [0, 1, 2].map((col) => ({ ...createHeroUnit('punchingDummy', col + 5, 1),
    row: 'back' as const, col, statuses: { ...unit.statuses, pin: 2 } }));
  const blocked = endTurn({ ...initial, heroes: [unit, ...dummies] });
  assert.ok(blocked.player.hp < initial.player.hp);
  assert.equal(blocked.heroes.find(h => h.uid === unit.uid)?.row, 'front');
});

void test('the Lowlands Rogue stabs twice in Sharp melee before its Backstep', () => {
  const stab = regionalMovesOf('rogue', getHero('rogue'), 0).find(move => move.name === 'Double Stab');
  assert.deepEqual(stab?.effects[0], { kind: 'attack', type: 'melee', amount: 3, hits: 2, weapon: 'sharp' });
});
