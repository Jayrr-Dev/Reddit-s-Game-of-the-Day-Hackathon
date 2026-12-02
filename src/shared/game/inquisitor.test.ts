import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurnSteps, heroAttackOf, plannedHeroMove, startCombat } from './combat.ts';
import { getHero, heroArchetypeOf } from './heroes.ts';
import { hashSeed } from './rng.ts';

void test('Inquisitor is an elite damaging support, with one nonstacking Might move', () => {
  const def = getHero('inquisitor');
  assert.equal(def.tier, 'elite');
  assert.equal(heroArchetypeOf('inquisitor'), 'support');
  assert.equal(def.moves.length, 6);
  assert.equal(def.moves.filter(move => move.effects.some(effect => effect.kind === 'might')).length, 1);

  const fight = startCombat({ hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['inquisitor', 'squire'],
    seed: hashSeed('inquisitor-edict'), might: 1, formation: 'furthest' });
  const cast = endTurnSteps(fight).find(step => step.move?.name === 'Edict of Might');
  assert.ok(cast, 'the actual enemy turn casts Edict of Might');
  assert.ok(cast.state.heroes.every(unit => unit.statuses.might === 6));
  const caster = cast.state.heroes.find(unit => unit.heroId === 'inquisitor')!;
  const squire = cast.state.heroes.find(unit => unit.heroId === 'squire')!;
  assert.notEqual(plannedHeroMove({ ...caster, moveIndex: 0 }, cast.state.heroes)?.move.name, 'Edict of Might');

  const baseline = { ...squire, statuses: { ...squire.statuses, might: 0 } };
  const melee = { kind: 'attack', type: 'melee', amount: 8, hits: 2 } as const;
  const magic = { ...melee, type: 'magic' } as const;
  assert.equal(heroAttackOf(squire, melee).perHit - heroAttackOf(baseline, melee).perHit, 6);
  assert.equal(heroAttackOf(squire, magic).perHit, heroAttackOf(baseline, magic).perHit);
});

void test('already-issued campaigns keep the prior Inquisitor moves', () => {
  const fight = startCombat({ hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['inquisitor'],
    seed: hashSeed('inquisitor-legacy'), might: 1, legacyInquisitor: true });
  assert.equal(plannedHeroMove(fight.heroes[0]!, fight.heroes)?.move.name, 'Absolution');
  assert.ok(!endTurnSteps(fight).some(step => step.move?.name === 'Edict of Might'));
});
