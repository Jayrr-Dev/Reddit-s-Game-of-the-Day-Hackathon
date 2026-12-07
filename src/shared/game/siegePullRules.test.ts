import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APPROVED_SIEGE_BY_REGION } from './approvedRoster.ts';
import { endTurn, plannedHeroMove, startCombat, type CombatSetup } from './combat.ts';
import { APPROVED_ROSTER_CONQUEST_VERSION, isConquestVersion, type AreaBattle, type AreaSite } from './conquestAreas.ts';
import { describeHeroIntent, describeHeroMoveList } from './describe.ts';
import { createEndless, ENDLESS_BATTLE_VERSION, isEndlessBattleVersion } from './endless.ts';
import { movesForHeroPhase } from './heroPhases.ts';
import { getCatalogHero, type HeroId } from './heroes.ts';
import { beginAreaBattle, createRun, type RunState } from './run.ts';
import { BALLISTA_WINCH_BACK, NO_SIEGE_PULL_CONQUEST_VERSION, NO_SIEGE_PULL_ENDLESS_VERSION, siegePullRules } from './siegePullRules.ts';
import type { CombatState, HeroUnit } from './types.ts';

const cfg = (id: HeroId, extra: Partial<CombatSetup> = {}) => startCombat({
  heroIds: [id], deck: ['backhand'], seed: 2283, hp: 500, maxHp: 500, might: 1, ...extra,
});
const ballista = getCatalogHero('ballista');
const winchIndex = ballista.moves.findIndex(move => move.name === BALLISTA_WINCH_BACK);
const ready = (combat: CombatState, moveIndex: number, row: HeroUnit['row']): CombatState =>
  ({ ...combat, heroes: [{ ...combat.heroes[0]!, row, moveIndex }] });

void test('current Ballista Winch Back is Guard 6 only in its rotation, the UI intent, and the actual turn', () => {
  const state = ready(cfg('ballista'), winchIndex, 'horizon');
  const intent = describeHeroIntent(state.heroes[0]!, state.heroes, 0, state.player);
  assert.equal(intent.name, BALLISTA_WINCH_BACK);
  assert.deepEqual(intent.intents.map(({ kind, text }) => [kind, text]), [['guard', '6']]);
  const moved = endTurn(state);
  assert.equal(moved.heroes[0]?.guard, 6);
  assert.equal(moved.heroes[0]?.row, 'horizon');
  assert.equal(moved.forcedMovement, undefined);
  assert.equal(moved.travelRows, state.travelRows);
  assert.ok(describeHeroMoveList('ballista').every(move => move.intents.every(chip => chip.kind !== 'pullPlayer')));
});

void test('all current siege kits and the defense-in-depth move filter reject pulling without affecting their shots', () => {
  for (const id of APPROVED_SIEGE_BY_REGION) {
    const def = getCatalogHero(id);
    const unit = cfg(id).heroes[0]!;
    const moves = movesForHeroPhase(unit, def);
    assert.ok(moves.every(move => move.effects.every(effect => effect.kind !== 'pullPlayer')), id);
    assert.deepEqual(siegePullRules(id, { name: 'Fallback', effects: [{ kind: 'pullPlayer', lines: 1 }, { kind: 'knockBack', lines: 2 }] }).effects,
      [{ kind: 'knockBack', lines: 2 }], id);
    const shoveIndex = moves.findIndex(move => move.closeRangeShove);
    const front = {
      ...unit, row: 'front' as const, siegeCloseKnockback: true as const, moveIndex: shoveIndex,
      // The fixture jumps to the scheduled shot, so Halo Charge has already completed.
      ...(id === 'judgmentEngine' && { judgmentSpearReady: true as const }),
    };
    if (id === 'ballista')
      assert.ok(def.moves.some(move => move.name === 'Siege Bolt' && move.effects.some(effect => effect.kind === 'knockBack' && effect.lines === 2)));
    else {
      assert.ok(shoveIndex >= 0, id);
      assert.deepEqual(plannedHeroMove(front, [front])?.move.effects, [{ kind: 'knockBack', lines: 2 }], id);
    }
  }
  const halberdier = getCatalogHero('gildedHalberdier').moves[0]!;
  assert.deepEqual(siegePullRules('gildedHalberdier', halberdier), halberdier);
  assert.ok(halberdier.effects.some(effect => effect.kind === 'pullPlayer'));
});

const site = { name: 'Test Road', kind: 'field', map: "King's Road", flavour: '' } as const satisfies AreaSite;
const battles: AreaBattle[] = [{ finish: 'elite', rooms: 0, secrets: 0, waves: [{ name: 'Siege', heroIds: ['ballista'], might: 1 }] }];
const runFixture = (run: RunState) => {
  const opened = beginAreaBattle(run, { site, stop: { kind: 'horde', heroIds: [], site }, battles, battle: 0, wave: 0 });
  assert.equal(opened.phase.kind, 'combat');
  return ready(opened.phase.combat, winchIndex, 'horizon');
};

void test('older signed Story and Daily runs retain the former Winch Back, newly issued versions do not', () => {
  assert.ok(isConquestVersion(NO_SIEGE_PULL_CONQUEST_VERSION));
  assert.ok(isConquestVersion(APPROVED_ROSTER_CONQUEST_VERSION));
  assert.ok(ENDLESS_BATTLE_VERSION >= NO_SIEGE_PULL_ENDLESS_VERSION);
  assert.ok(isEndlessBattleVersion(19));
  const story = (version: typeof NO_SIEGE_PULL_CONQUEST_VERSION | typeof APPROVED_ROSTER_CONQUEST_VERSION) =>
    createRun('siege-replay', undefined, 0, 0, [], undefined, 1, undefined, false, version);
  for (const [run, legacy] of [
    [story(APPROVED_ROSTER_CONQUEST_VERSION), true], [story(NO_SIEGE_PULL_CONQUEST_VERSION), false],
    [createEndless('siege-daily', ['backhand'], 19), true], [createEndless('siege-daily', ['backhand'], ENDLESS_BATTLE_VERSION), false],
  ] as const) {
    const combat = runFixture(run);
    assert.equal(!!combat.heroes[0]?.legacySiegePull, legacy);
    const output = movesForHeroPhase(combat.heroes[0]!, ballista).find(move => move.name === BALLISTA_WINCH_BACK);
    assert.equal(output?.name, BALLISTA_WINCH_BACK);
    assert.equal(output?.effects.some(effect => effect.kind === 'pullPlayer'), legacy);
  }
});
