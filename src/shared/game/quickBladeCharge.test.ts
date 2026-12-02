import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startCombat, plannedHeroMove, endTurn } from './combat.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { getHero, type HeroId } from './heroes.ts';
import { regionalMovesOf } from './regionalHeroMoves.ts';

const quick = [
  [0, 'squire', 'Swing'],
  [2, 'elfBladedancer', 'Twin Knives'],
  [3, 'penitentBlade', 'Penance'],
  [6, 'desertBlade', 'Dune Cut'],
  [8, 'angelAssassin', 'Silent Strike'],
] as const;

void test('fast blade units get one Charge line before an existing melee attack', () => {
  for (const [region, heroId, name] of quick) {
    const definition = getHero(heroId);
    assert.ok(definition.tier === 'grunt' || definition.tier === 'officer');
    const kit = regionalMovesOf(heroId, definition, region);
    const newMoves = kit.filter(move => move.effects.some(e => e.kind === 'advanceSelf'));
    assert.equal(newMoves.length, 1, heroId);
    assert.equal(newMoves[0]?.name, name);
    assert.deepEqual(newMoves[0]?.effects[0], { kind: 'advanceSelf', lines: 1 });
    assert.equal(newMoves[0]?.effects[1]?.kind, 'attack');
    assert.equal(describeHeroMoveList(heroId, undefined, region).find(m => m.name === name)?.intents[0]?.kind, 'advance');
  }
  for (const [region, heroId] of [[4, 'tunnelCutter'], [7, 'sunKnight'], [0, 'twinAxeKnight']] as readonly (readonly [number, HeroId])[]) {
    const definition = getHero(heroId);
    assert.ok(!regionalMovesOf(heroId, definition, region).some(m => m.effects.some(e => e.kind === 'advanceSelf')));
  }
});

void test('one-line Charge is shown in intent and resolves before melee without bypassing Pin or distance', () => {
  for (const [region, heroId, name] of quick) {
    const fight = startCombat({ hp: 66, maxHp: 66, heroIds: [heroId], deck: [], might: 1, seed: 172, regionalMoveRegion: region });
    const kit = regionalMovesOf(heroId, getHero(heroId), region);
    const unit = { ...fight.heroes[0]!, row: 'back' as const, moveIndex: kit.findIndex(m => m.name === name) };
    assert.equal(describeHeroIntent(unit, [unit]).intents[0]?.kind, 'advance', heroId);
    const result = endTurn({ ...fight, heroes: [unit] });
    const retreats = kit.find(m => m.name === name)?.effects.some(e => e.kind === 'retreatSelf');
    assert.equal(result.heroes[0]?.row, retreats ? 'back' : 'front', heroId);
    assert.ok(result.player.hp < fight.player.hp, heroId);
    const pinned = { ...unit, statuses: { ...unit.statuses, pin: 2 } };
    const distant = { ...unit, row: 'horizon' as const };
    assert.notEqual(plannedHeroMove(pinned, [pinned])?.move.name, name, heroId);
    assert.notEqual(plannedHeroMove(distant, [distant])?.move.name, name, heroId);
  }
});
