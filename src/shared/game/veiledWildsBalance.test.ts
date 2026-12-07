import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { slowGrowthPowerRatio, slowGrowthStatFactor, slowOfficerPowerRatio } from '../constants/tierGrowth.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { powerLevelOf } from '../balance/unitPower.ts';
import { campaignPreviewsOf } from './campaignUnitPreview.ts';
import { endTurn, startCombat } from './combat.ts';
import { buildAreaBattles, conquestStops, isConquestVersion, type AreaSite, type ConquestVersion } from './conquestAreas.ts';
import { GLACIER_MARCH_BALANCE_VERSION as PREVIOUS } from './glacierMarchBalance.ts';
import { getHero, type HeroId } from './heroes.ts';
import { movesForHeroPhase } from './heroPhases.ts';
import { beginAreaBattle, createRun, runReducer } from './run.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { createSandboxWith, describeUnitStats } from './sandbox.ts';
import { VEILED_WILDS_BALANCE_VERSION as CURRENT, VEILED_WILDS_BOSS_MIGHT, VEILED_WILDS_HP, VEILED_WILDS_REGION } from './veiledWildsBalance.ts';

const site: AreaSite = { kind: 'field', name: 'Test grove', map: 'Elven Forest', flavour: '' };

function fight(version: ConquestVersion, id: HeroId, region = VEILED_WILDS_REGION as number, might = 1) {
  const base = createRun('wilds-audit', undefined, 0, 0, [], undefined, 1, undefined, false, version);
  let next = beginAreaBattle({ ...base, stop: region * STOPS_PER_REGION + 1 }, {
    site, stop: { kind: 'horde', heroIds: [], site }, wave: 0, battle: 0,
    battles: [{ finish: id in VEILED_WILDS_BOSS_MIGHT ? 'location-boss' : 'elite', rooms: 0, secrets: 0,
      waves: [{ name: 'Entry', heroIds: [id], might }] }],
  });
  if (next.phase.kind === 'rest-site') {
    next = runReducer(next, { type: 'restSite', choice: 'rest' });
    next = runReducer(next, { type: 'restSite', choice: 'continue' });
  }
  assert.equal(next.phase.kind, 'combat');
  return next.phase.combat;
}

void test('only fresh Act 3 Story uses the new enemy HP and skills', () => {
  assert.ok(isConquestVersion(CURRENT));
  const old = fight(PREVIOUS, 'entSapling').heroes[0]!;
  const now = fight(CURRENT, 'entSapling').heroes[0]!;
  const move = (unit: typeof now) => movesForHeroPhase(unit, getHero('entSapling'))[1]!;
  assert.equal(old.maxHp, 28);
  assert.equal(now.maxHp, 82);
  assert.ok(move(now).effects.some(effect => effect.kind === 'attack' && effect.amount === 11));
  assert.ok(move(now).effects.some(effect => effect.kind === 'poison'));
  assert.ok(!move(old).effects.some(effect => effect.kind === 'poison'));
  for (const [id, region] of [['squire', 0], ['glacierWarden', 1], ['battleNun', 3]] as const) {
    assert.deepEqual(fight(CURRENT, id, region).heroes, fight(PREVIOUS, id, region).heroes);
  }
});

void test('both city routes, Envy, and the capital use the tuned boss might without changing routes', () => {
  const bosses = (version: ConquestVersion) => {
    const mights: Record<string, number | undefined> = {};
    for (let stop = 2 * STOPS_PER_REGION + 1; stop <= 3 * STOPS_PER_REGION; stop++) {
      for (const branch of [0, 1] as const) {
        for (const [option, entry] of conquestStops('wild-audit-0', stop, branch, version, true).entries()) {
          if (!entry.site) continue;
          for (const battle of buildAreaBattles(entry.site, 'wild-audit-0', stop, option, version)) {
            const wave = battle.waves.at(-1)!;
            const id = wave.heroIds[0];
            if (id && id in VEILED_WILDS_BOSS_MIGHT) mights[id] = wave.might;
          }
        }
      }
    }
    return mights;
  };
  assert.deepEqual(bosses(PREVIOUS), { elfQueen: 2.76, mageBorneAzula: 1.26, grandangelRaziel: 2.65, envy: 2.85 });
  assert.deepEqual(bosses(CURRENT), VEILED_WILDS_BOSS_MIGHT);
});

void test('the Queen uses the Veiled sapling kit with reduced summon HP', () => {
  const opening = startCombat({
    hp: 999, maxHp: 999, deck: ['backhand'], heroIds: ['elfQueen'], might: VEILED_WILDS_BOSS_MIGHT.elfQueen!,
    seed: 3, formation: 'furthest', campaignRules: true, regionalMoveRegion: VEILED_WILDS_REGION, tunedRegion: VEILED_WILDS_REGION,
  });
  const result = endTurn(opening);
  const saplings = result.heroes.filter(hero => hero.heroId === 'entSapling');
  assert.equal(saplings.length, 2);
  // 45 HP before v151; the slower Grunt growth shrinks it with the other Act 3 grunts.
  assert.ok(saplings.every(unit => unit.maxHp === Math.round(45 * slowGrowthStatFactor(VEILED_WILDS_REGION)) &&
    movesForHeroPhase(unit, getHero(unit.heroId))[1]!.effects.some(effect => effect.kind === 'poison')));
});

void test('Training and Power preview match Story stats and the Act 3 score bands', () => {
  const id = 'elfBladedancer';
  const preview = campaignPreviewsOf(id).find(context => context.region === VEILED_WILDS_REGION)!;
  const training = createSandboxWith(32, [id], true, undefined, undefined, undefined, undefined, undefined, preview.might, undefined, preview.region).heroes[0]!;
  const story = fight(LATEST_CONQUEST_VERSION, id).heroes[0]!;
  assert.equal(training.maxHp, story.maxHp);
  assert.equal(describeUnitStats(id, preview.might, preview.region).find(row => row.label === 'HP')?.value, String(story.maxHp));
  assert.deepEqual(movesForHeroPhase(training, getHero(id)), movesForHeroPhase(story, getHero(id)));
  for (const id of new Set([...Object.keys(VEILED_WILDS_HP), ...Object.keys(VEILED_WILDS_BOSS_MIGHT)]) as Set<HeroId>) {
    const tier = getHero(id).tier;
    // Grunts and Elites follow the slower v151 growth (constants/tierGrowth.ts).
    const slow = slowGrowthPowerRatio(VEILED_WILDS_REGION);
    const target = id === 'elfQueen' || id === 'mageBorneAzula' ? 316 : tier === 'boss' ? 632 : tier === 'officer' ? 195 * slowOfficerPowerRatio(VEILED_WILDS_REGION) : tier === 'elite' ? 131 * slow : 46 * slow;
    const score = powerLevelOf(id, VEILED_WILDS_BOSS_MIGHT[id] ?? 1, VEILED_WILDS_REGION);
    // The slow-growth stat factor is an estimate, so Grunts and Elites get a looser band.
    assert.ok(Math.abs(score - target) / target < (tier === 'grunt' || tier === 'elite' || tier === 'officer' ? .35 : .12), `${id}: ${score} vs ${target}`);
  }
});
