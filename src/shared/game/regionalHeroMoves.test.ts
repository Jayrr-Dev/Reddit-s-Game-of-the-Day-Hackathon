import { isApprovedRosterId } from './approvedRoster.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, plannedHeroMove, startCombat } from './combat.ts';
import { beginAreaBattle, createRun, runReducer } from './run.ts';
import { REGIONAL_MOVES_CONQUEST_VERSION as CURRENT, isConquestVersion, type ConquestVersion, type AreaSite } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { CHAMPION_IDS, getHero, REGIONAL_UNIT_IDS, type HeroId } from './heroes.ts';
import { REGIONAL_SCENARIO_POOLS, pickRegionalScenario } from './regionalScenarios.ts';
import { movesForHeroPhase } from './heroPhases.ts';
import { regionalMovesOf } from './regionalHeroMoves.ts';
import { describeHeroMoveList } from './describe.ts';

const site: AreaSite = { kind: 'field', name: 'Test Road', map: "King's Road", flavour: '' };

void test('every campaign region has a moveset for each native grunt, officer and elite', () => {
  const exceptions = new Set<HeroId>(['dwarfCannon', 'inquisitor', 'apollyonSeraph']);
  for (const [region, roster] of REGIONAL_UNIT_IDS.entries()) {
    const candidates = new Set<HeroId>([
      ...Object.values(roster).flat(),
      ...(REGIONAL_SCENARIO_POOLS[region] ?? []).flatMap(scenario => scenario.heroIds),
      ...(region === 0 ? CHAMPION_IDS : []),
    ]);
    // Each tier has only a small fixed pool; sampling also covers authored veteran rosters.
    for (const tier of ['skirmish', 'standard', 'elite'] as const) {
      for (let seed = 1; seed <= 48; seed++) {
        for (const hero of pickRegionalScenario(region, seed * 3271, tier, true)?.heroIds ?? []) candidates.add(hero);
      }
    }
    for (const id of candidates) {
      const hero = getHero(id);
      const moves = regionalMovesOf(id, hero, region);
      assert.ok(moves.length > 0);
      if (isApprovedRosterId(id) || exceptions.has(id) || hero.tier === 'boss' || hero.tier === 'summon') assert.equal(moves, hero.moves);
      else assert.notEqual(moves, hero.moves, `${region}: ${id} is missing a regional kit`);
      for (const m of moves) for (const e of m.effects) {
        if ('amount' in e && e.amount !== undefined) assert.ok(Number.isFinite(e.amount) && e.amount > 0, `${id}: ${m.name}`);
        if (e.kind === 'attack') assert.ok(e.hits >= 1);
      }
    }
  }
});

void test('preview and battle use one regional source; legacy and unthemed encounters use base moves', () => {
  assert.ok(isConquestVersion(CURRENT));
  const hero = getHero('glacierWarden');
  const setup = { hp: 66, maxHp: 66, deck: [], heroIds: ['glacierWarden' as const], might: 1, seed: 7 };
  const themed = startCombat({ ...setup, regionalMoveRegion: 1 });
  const warden = themed.heroes[0]!;
  const planned = plannedHeroMove(warden, themed.heroes);
  assert.ok(planned);
  assert.equal(planned.move, regionalMovesOf('glacierWarden', hero, 1)[planned.index]);
  assert.deepEqual(describeHeroMoveList('glacierWarden', 1, 1).map(m => m.name),
    regionalMovesOf('glacierWarden', hero, 1).map(m => m.name));
  assert.equal(movesForHeroPhase(startCombat(setup).heroes[0]!, hero), hero.moves);
  assert.notEqual(regionalMovesOf('priest', getHero('priest'), 0), regionalMovesOf('priest', getHero('priest'), 3));
  assert.equal(regionalMovesOf('glacierWarden', hero, 8), hero.moves);
});

void test('campaign opening and reinforcement waves carry region without furnishing it to older saves or Endless', () => {
  const start = (version: ConquestVersion, finish: 'elite' | 'endless-boss' = 'elite') => {
    const run = { ...createRun('regional-moves-test', undefined, 0, 0, [], undefined, 1, undefined, false, version), stop: STOPS_PER_REGION + 1 };
    return beginAreaBattle(run, {
      site, stop: { kind: 'horde', heroIds: [], site }, wave: 0, battle: 0,
      battles: [{ finish, rooms: 0, secrets: 0, waves: [
        { name: 'Opening', heroIds: ['glacierWarden'] }, { name: 'Reinforcements', heroIds: ['snowRanger'] },
      ] }],
    });
  };
  const current = start(CURRENT);
  assert.equal(current.phase.kind, 'combat');
  assert.equal(current.phase.combat.heroes[0]?.regionalMoveRegion, 1);
  const opening = current.phase;
  const pending = { ...current, area: { ...current.area!, wavePending: true },
    phase: { ...opening, combat: { ...opening.combat, heroes: [], waveArrival: false } } };
  const next = runReducer(pending, { type: 'nextBattleWave' });
  assert.equal(next.phase.kind, 'combat');
  assert.equal(next.phase.combat.heroes[0]?.heroId, 'snowRanger');
  assert.equal(next.phase.combat.heroes[0]?.regionalMoveRegion, 1);
  for (const other of [start(15), start(CURRENT, 'endless-boss')]) {
    assert.equal(other.phase.kind, 'combat');
    assert.equal(other.phase.combat.heroes[0]?.regionalMoveRegion, undefined);
  }
});

void test('regional attacks really apply poison; boss, protected kits, and boss summons stay original', () => {
  const fight = startCombat({ hp: 66, maxHp: 66, deck: [], heroIds: ['elfBladedancer'], might: 1, seed: 3, regionalMoveRegion: 2 });
  const unit = fight.heroes[0]!;
  const hero = getHero(unit.heroId);
  const moves = regionalMovesOf(unit.heroId, hero, 2);
  const index = moves.findIndex(move => move.effects.some(effect => effect.kind === 'poison') &&
    move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee'));
  assert.ok(index >= 0);
  const result = endTurn({ ...fight, heroes: [{ ...unit, row: 'front', moveIndex: index }] });
  assert.ok(result.player.statuses.poison > 0);
  for (const id of ['archangelMikhael', 'holyKing', 'apollyonSeraph', 'inquisitor', 'dwarfCannon'] as const) {
    const definition = getHero(id);
    for (let region = 0; region < 9; region++) assert.equal(regionalMovesOf(id, definition, region), definition.moves);
  }
  const summon = getHero('angelArcher');
  assert.equal(regionalMovesOf('angelArcher', summon), summon.moves);
  assert.notEqual(regionalMovesOf('angelArcher', summon, 8), summon.moves);
});

void test('a regional charge advances from midline and still lands its named strike on the frontline', () => {
  const fight = startCombat({ hp: 66, maxHp: 66, deck: [], heroIds: ['squire'], might: 1, seed: 3, regionalMoveRegion: 0 });
  const unit = fight.heroes[0]!;
  for (const row of ['back', 'front'] as const) {
    const squire = { ...unit, row, moveIndex: 0 };
    const planned = plannedHeroMove(squire, [squire]);
    assert.equal(planned?.move.name, 'Swing');
    assert.equal(planned.move.effects.some(effect => effect.kind === 'attack'), true);
    assert.equal(planned.move.effects.some(effect => effect.kind === 'advanceSelf'), row === 'back');
    const resolved = endTurn({ ...fight, heroes: [squire] });
    assert.equal(resolved.heroes[0]?.row, 'front');
    assert.ok(resolved.player.hp < fight.player.hp);
  }
});
