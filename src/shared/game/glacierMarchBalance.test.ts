import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COST_CURVE_CONFIG } from '../balance/costCurveConfig.ts';
import { threatOf, toughnessOf } from '../balance/unitPower.ts';
import { ARCANE_CHARGE_CONQUEST_VERSION as PREVIOUS, LATEST_CONQUEST_VERSION, buildAreaBattles, conquestStops, isConquestVersion, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { GLACIER_MARCH_BALANCE_VERSION as CURRENT, GLACIER_MARCH_BOSS_MIGHT, GLACIER_MARCH_HP } from './glacierMarchBalance.ts';
import { getHero, type HeroId } from './heroes.ts';
import { campaignPreviewsOf } from './campaignUnitPreview.ts';
import { createSandboxWith, describeUnitStats } from './sandbox.ts';
import { movesForHeroPhase } from './heroPhases.ts';
import { beginAreaBattle, createRun, runReducer } from './run.ts';
import { STOPS_PER_REGION } from './rules.ts';

const site: AreaSite = { kind: 'field', name: 'Test road', map: "King's Road", flavour: '' };

function opening(version: ConquestVersion, id: HeroId, region = 1, might = 1) {
  const base = createRun('glacier-check', undefined, 0, 0, [], undefined, 1, undefined, false, version);
  let next = beginAreaBattle({ ...base, stop: region * STOPS_PER_REGION + 1 }, {
    site, stop: { kind: 'horde', heroIds: [], site }, wave: 0, battle: 0,
    battles: [{ finish: id in GLACIER_MARCH_BOSS_MIGHT ? 'region-boss' : 'elite', rooms: 0, secrets: 0,
      waves: [{ name: 'Opening', heroIds: [id], might }] }],
  });
  if (next.phase.kind === 'rest-site') {
    next = runReducer(next, { type: 'restSite', choice: 'rest' });
    next = runReducer(next, { type: 'restSite', choice: 'continue' });
  }
  assert.equal(next.phase.kind, 'combat');
  return next.phase.combat.heroes[0]!;
}

void test('only new Glacier March Story units receive the revised HP and skill kit', () => {
  assert.ok(isConquestVersion(CURRENT));
  const hero = getHero('glacierWarden');
  const old = opening(PREVIOUS, 'glacierWarden');
  const now = opening(CURRENT, 'glacierWarden');
  assert.equal(old.maxHp, 20);
  assert.equal(now.maxHp, 35);
  const attack = (unit: typeof now) => movesForHeroPhase(unit, hero)[1]!.effects.find(effect => effect.kind === 'attack')?.amount;
  assert.equal(attack(old), 5);
  assert.equal(attack(now), 8);
  assert.equal(opening(CURRENT, 'glacierWarden', 0).maxHp, 20);
  assert.deepEqual(opening(CURRENT, 'squire', 0), opening(PREVIOUS, 'squire', 0));
});

void test('new Glacier March encounters select the tuned city, capital, and secret boss might', () => {
  const bosses = (version: ConquestVersion) => {
    const byId: Record<string, number | undefined> = {};
    for (let stop = STOPS_PER_REGION + 1; stop <= STOPS_PER_REGION * 2; stop++) {
      for (const [option, entry] of conquestStops('audit-0', stop, 0, version, true).entries()) {
        if (!entry.site) continue;
        for (const battle of buildAreaBattles(entry.site, 'audit-0', stop, option, version)) {
          const wave = battle.waves.at(-1)!;
          const id = wave.heroIds[0];
          if (id && id in GLACIER_MARCH_BOSS_MIGHT) byId[id] = wave.might;
        }
      }
    }
    return byId;
  };
  assert.deepEqual(bosses(PREVIOUS), { heroOfTheNorth: 1.34, grandangelGeonosis: 2.25, sloth: 1.65 });
  assert.deepEqual(bosses(CURRENT), GLACIER_MARCH_BOSS_MIGHT);
  const geonosis = movesForHeroPhase(opening(CURRENT, 'grandangelGeonosis', 1, 1.09), getHero('grandangelGeonosis'));
  assert.ok(geonosis.find(move => move.name === 'Whitefall')?.effects.some(effect => effect.kind === 'frost'));
  assert.ok(geonosis.find(move => move.name === 'Absolute Winter')?.effects.some(effect => effect.kind === 'knockBack'));
  assert.equal(movesForHeroPhase(opening(CURRENT, 'sloth', 1, .94), getHero('sloth')), getHero('sloth').moves);
});

void test('the Glacier unit preview and training fight use the same HP and moves as Story', () => {
  const id = 'glacierWarden';
  const preview = campaignPreviewsOf(id).find(context => context.region === 1)!;
  const training = createSandboxWith(32, [id], true, undefined, undefined, undefined, undefined, undefined, preview.might, undefined, preview.region).heroes[0]!;
  const story = opening(LATEST_CONQUEST_VERSION, id);
  assert.equal(training.maxHp, story.maxHp);
  assert.equal(describeUnitStats(id, preview.might, preview.region).find(row => row.label === 'HP')?.value, String(story.maxHp));
  assert.deepEqual(movesForHeroPhase(training, getHero(id)), movesForHeroPhase(story, getHero(id)));
});

void test('Glacier March roster sits near the locked Act 2 power targets', () => {
  for (const id of [...Object.keys(GLACIER_MARCH_HP), ...Object.keys(GLACIER_MARCH_BOSS_MIGHT)] as HeroId[]) {
    const hero = getHero(id);
    const might = GLACIER_MARCH_BOSS_MIGHT[id] ?? 1;
    const unit = opening(CURRENT, id, 1, might);
    const def = { ...hero, maxHp: GLACIER_MARCH_HP[id] ?? hero.maxHp, moves: movesForHeroPhase(unit, hero) };
    const score = threatOf(COST_CURVE_CONFIG, def) * toughnessOf(COST_CURVE_CONFIG, def) * might ** 2 / 24;
    const target = id === 'heroOfTheNorth' ? 155 : hero.tier === 'boss' ? 310 : hero.tier === 'elite' ? 49 : 17;
    assert.ok(Math.abs(score - target) / target < .16, `${id}: ${score.toFixed(1)} vs ${target}`);
  }
});
