import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHeroUnit, endTurn, plannedHeroMove, startCombat } from './combat.ts';
import { heavyOf, pushHero } from './battlefield.ts';
import { getHero, type HeroId } from './heroes.ts';
import { MOUNTED_CHARGES, regionalMovesOf } from './regionalHeroMoves.ts';

const roster = ['mammothRider', 'sandStriderRider', 'griffonKnight', 'wyvernRider', 'dragonRiderCaptain', 'fulgurDragonknight'] as const satisfies readonly HeroId[];

void test('Mammoth Rider has Heavy 2 against forced displacement', () => {
  const mammoth = { ...createHeroUnit('mammothRider', 1, 1), row: 'front' as const, col: 1 };
  assert.equal(heavyOf(mammoth), 2);
  assert.equal(pushHero([mammoth], mammoth.uid, 2)[0]?.row, 'front');
  assert.equal(pushHero([mammoth], mammoth.uid, 3)[0]?.row, 'back');
});

void test('all six mounted models use their configured charges, while older replays keep their kits', () => {
  for (const id of roster) {
    const def = getHero(id);
    const kit = MOUNTED_CHARGES[id];
    const moves = regionalMovesOf(id, def);
    assert.equal(moves.filter(move => move.effects.some(effect => effect.kind === 'advanceSelf' && effect.mountedCharge)).length, kit.attacks.length, id);
    for (const move of moves) for (const effect of move.effects)
      if (effect.kind === 'advanceSelf' && effect.mountedCharge) assert.equal(effect.lines, kit.lines);
    assert.equal(regionalMovesOf(id, def, undefined, false), def.moves);
  }
  assert.ok(!regionalMovesOf('wingedLancer', getHero('wingedLancer')).some(move => move.effects.some(effect => effect.kind === 'advanceSelf' && effect.mountedCharge)));
});

void test('a front-line mounted charge boosts its melee swing with Momentum, but Pin shuts off that boost', () => {
  const base = startCombat({ hp: 100, maxHp: 100, deck: ['ruin'], heroIds: ['sandStriderRider'], seed: 10, might: 1 });
  const actor = { ...createHeroUnit('sandStriderRider', 1, 1), row: 'front' as const, col: 1, moveIndex: 1 };
  const run = (mounted: boolean, pinned = false) => {
    const unit = { ...actor, ...(mounted && { mountedTactics: true as const }), statuses: { ...actor.statuses, pin: Number(pinned) } };
    assert.equal(plannedHeroMove(unit, [unit])?.move.name, 'Staff Strike');
    return endTurn({ ...base, heroes: [unit] });
  };
  const ordinary = run(false), charge = run(true), pinned = run(true, true);
  assert.ok(charge.player.hp < ordinary.player.hp);
  assert.equal(pinned.player.hp, ordinary.player.hp);
  assert.equal(charge.heroes[0]?.statuses.momentum, 0);
});
