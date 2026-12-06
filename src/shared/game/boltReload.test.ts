import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, endTurnSteps, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroIntent } from './describe.ts';
import { HEROES, getHero, type HeroId } from './heroes.ts';
import { movesForHeroPhase, spendsBolt } from './heroPhases.ts';
import type { CombatState } from './types.ts';
import { createRun, runReducer } from './run.ts';
import { createEndless } from './endless.ts';

function setup(heroId: HeroId, region?: number, boltReloads = true): CombatState {
  const state = startCombat({
    hp: 800, maxHp: 800, deck: ['backhand'], heroIds: [heroId], seed: 9, might: 1,
    boltReloads, trainingSniper: true, ...(region === undefined ? {} : { regionalMoveRegion: region }),
  });
  return { ...state, heroes: state.heroes.map(unit => ({ ...unit, row: (heroId === 'ballista' ? 'horizon' : 'back') as 'back' | 'horizon' })) };
}

const plan = (state: ReturnType<typeof setup>) => plannedHeroMove(state.heroes[0]!, state.heroes);

void test('all catalog bolt weapons reload once, without changing their attack order', () => {
  const ids = (Object.keys(HEROES) as HeroId[]).filter(id => id !== 'dwarfCannon').filter(id => {
    const unit = setup(id).heroes[0]!;
    return movesForHeroPhase(unit, getHero(id)).some(move => move.effects.some(effect => spendsBolt(unit, effect)));
  });
  assert.ok(ids.includes('ballista') && ids.includes('townCrossbowman') && ids.includes('dwarfCrossbow'));
  for (const id of ids) {
    let ready = setup(id);
    let found = false;
    for (let i = 0; i < 10; i++) {
      const unit = ready.heroes[0]!;
      const action = plan(ready);
      const fired = endTurn(ready);
      if (!action?.move.effects.some(effect => spendsBolt(unit, effect))) { ready = fired; continue; }
      found = true;
      assert.equal(fired.heroes[0]!.boltReloadPending, true, id);
      assert.equal(plan(fired)?.move.name, 'Reload', id);
      const intent = describeHeroIntent(fired.heroes[0]!, fired.heroes, 0, fired.player);
      assert.equal(intent.intents[0]?.kind, 'reload', id);
      const reloaded = endTurn(fired);
      assert.equal(reloaded.player.hp, fired.player.hp, id);
      assert.equal(reloaded.heroes[0]!.boltReloadPending, undefined, id);
      assert.notEqual(plan(reloaded)?.move.name, 'Reload', id);
      break;
    }
    assert.ok(found, id);
  }
});

void test('the regional Musketeer keeps the Guard from its existing reload', () => {
  const fired = endTurn(setup('dwarfMusketeer', 4));
  assert.equal(plan(fired)?.move.name, 'Reload');
  assert.ok(plan(fired)?.move.effects.some(effect => effect.kind === 'guard'));
  const loaded = endTurn(fired);
  assert.equal(fired.player.hp, loaded.player.hp);
  assert.equal(plan(loaded)?.move.name, 'Musket Fire');
});

void test('the cannon keeps its authored cycle, bows and earlier runs gain no reload', () => {
  const cannon = endTurn(setup('dwarfCannon'));
  assert.equal(plan(cannon)?.move.name, 'Reload');
  assert.equal(cannon.heroes[0]!.boltReloadPending, undefined);
  assert.equal(plan(endTurn(cannon))?.move.name, 'Grapeshot');
  const archer = endTurn(setup('archer'));
  assert.equal(archer.heroes[0]!.boltReloadPending, undefined);
  assert.notEqual(plan(archer)?.move.name, 'Reload');
  const prior = endTurn(setup('ballista', undefined, false));
  assert.equal(prior.heroes[0]!.boltReloadPending, undefined);
  assert.notEqual(plan(prior)?.move.name, 'Reload');
});

void test('reload survives a frozen turn and still spends the next available action', () => {
  const fired = endTurn(setup('ballista'));
  const frozen = { ...fired, heroes: [{ ...fired.heroes[0]!, frozenTurns: 1 }] };
  assert.equal(plan(frozen), null);
  const thawed = endTurn(frozen);
  assert.equal(plan(thawed)?.move.name, 'Reload');
  const steps = endTurnSteps(thawed);
  assert.ok(steps.some(step => step.move?.name === 'Reload' && step.attackType === null));
  assert.equal(steps.at(-1)?.state.player.hp, thawed.player.hp);
});

void test('new Story and Daily drafts alone receive the new rules', () => {
  for (const version of [54, 55] as const) {
    const run = runReducer(createRun('bolt-rules-test', undefined, 0, 0, [], undefined, 1, undefined, false, version), {type:'chooseStop',option:0});
    assert.equal(run.phase.kind, 'combat');
    assert.equal(!!run.phase.combat.heroes[0]!.boltReloads, version === 55);
  }
  for (const version of [7, 8] as const) {
    const run = createEndless('bolt-rules-test', ['backhand'], version);
    assert.equal(run.phase.kind, 'combat');
    assert.equal(!!run.phase.combat.heroes[0]!.boltReloads, version === 8);
  }
});
