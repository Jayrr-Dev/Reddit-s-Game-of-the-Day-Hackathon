import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CURIO_AMBUSH_CONQUEST_VERSION,
  GLACIER_MATCH_GIRL_CONQUEST_VERSION,
  type AreaBattle,
  type AreaSite,
  type ConquestVersion,
} from './conquestAreas.ts';
import { buildCurioAmbush } from './curioAmbush.ts';
import {
  CURIO_FIGHT_BASE_PERCENT,
  ROAMING_SLOTH_PERCENT,
  curioFightChance,
  nextCurioOdds,
  rollCurioOutcome,
  roamingSlothChance,
} from './curioOdds.ts';
import { createHeroUnit } from './combat.ts';
import { hashSeed } from './rng.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { STOPS_PER_REGION } from './rules.ts';

// --- FIXTURES ---
const road: AreaSite = {
  name: 'Wayside Trail',
  kind: 'field',
  map: 'Wayside Road',
  flavour: '',
};
const battle: AreaBattle = {
  finish: 'elite',
  waves: [{ name: 'Watch', heroIds: ['squire'] }],
  rooms: 3,
  secrets: 0,
};
const keys = Array.from({ length: 300 }, (_, index) => 'curio-ambush-' + index);

/** A run standing on a field map at its first Curio, in region 0. */
const camp = (
  dailyKey: string,
  version: ConquestVersion = CURIO_AMBUSH_CONQUEST_VERSION
): RunState => ({
  ...createRun(
    dailyKey,
    undefined,
    0,
    0,
    [],
    undefined,
    1,
    undefined,
    false,
    version
  ),
  area: {
    site: road,
    stop: { kind: 'elite', site: road, heroIds: [] },
    battle: 0,
    wave: 0,
    battles: [battle],
  },
  phase: { kind: 'area-camp', explored: 0 },
});
const visit = (room: number) =>
  ({
    type: 'areaCamp',
    choice: 'explore',
    room,
    chooseReward: true,
    eventLibrary: true,
  }) as const;
const isSloth = (run: RunState) =>
  run.phase.kind === 'sin-curio' && run.phase.sin === 'sloth';
const isAmbush = (run: RunState) =>
  run.phase.kind === 'combat' && !!run.area?.curioAmbush;
/** Some road rooms are guarded by a side-route Skirmish, which never rolls Curio odds. */
const isGuardedRoom = (run: RunState) =>
  run.phase.kind === 'combat' && !run.area?.curioAmbush;

// --- ODDS ---
void test('fight chance starts at 10% and rises 10% per Curio without a fight', () => {
  assert.equal(CURIO_FIGHT_BASE_PERCENT, 10);
  assert.deepEqual(
    [0, 1, 2, 5, 9, 20].map(curioFightChance),
    [10, 20, 30, 60, 100, 100]
  );
});

void test('Sloth starts at its old 8% and rises 5% per road Curio without a shop', () => {
  assert.deepEqual([0, 1, 2, 10, 30].map(roamingSlothChance), [
    ROAMING_SLOTH_PERCENT,
    13,
    18,
    58,
    100,
  ]);
});

void test('Sloth keeps the low rolls, the fight takes the next band, events keep the rest', () => {
  const count = (outcomes: string[], kind: string) =>
    outcomes.filter((outcome) => outcome === kind).length;
  for (let fightMisses = 0; fightMisses < 12; fightMisses++) {
    for (const shopMisses of [0, 3]) {
      const outcomes = Array.from({ length: 100 }, (_, roll) =>
        rollCurioOutcome(roll, { fightMisses, shopMisses }, true)
      );
      const sloth = roamingSlothChance(shopMisses);
      assert.equal(count(outcomes, 'sloth'), sloth);
      assert.equal(
        count(outcomes, 'ambush'),
        Math.min(100 - sloth, curioFightChance(fightMisses))
      );
    }
  }
  const offRoad = Array.from({ length: 100 }, (_, roll) =>
    rollCurioOutcome(roll, { fightMisses: 0, shopMisses: 4 }, false)
  );
  assert.equal(count(offRoad, 'sloth'), 0);
  assert.equal(count(offRoad, 'ambush'), CURIO_FIGHT_BASE_PERCENT);
});

void test('a fight resets the fight chance, a shop resets the shop chance, off-road visits leave Sloth alone', () => {
  const odds = { fightMisses: 2, shopMisses: 3 };
  assert.deepEqual(nextCurioOdds(odds, 'event', true), {
    fightMisses: 3,
    shopMisses: 4,
  });
  assert.deepEqual(nextCurioOdds(odds, 'ambush', true), {
    fightMisses: 0,
    shopMisses: 4,
  });
  assert.deepEqual(nextCurioOdds(odds, 'sloth', true), {
    fightMisses: 3,
    shopMisses: 0,
  });
  assert.deepEqual(nextCurioOdds(odds, 'event', false), {
    fightMisses: 3,
    shopMisses: 3,
  });
});

// --- SCENARIOS ---
void test('each region sends a 1 to 3 wave ambush from its own roster', () => {
  const waveCounts = Array.from(
    { length: 9 },
    (_, region) =>
      buildCurioAmbush(
        hashSeed('ambush-waves:' + region),
        region * STOPS_PER_REGION + 1
      ).waves.length
  );
  assert.deepEqual(waveCounts, [1, 1, 1, 2, 2, 2, 3, 3, 3]);
  const late = buildCurioAmbush(
    hashSeed('ambush-late'),
    8 * STOPS_PER_REGION + 1
  );
  assert.ok(
    late.waves.every(
      (wave) => wave.heroIds.length > 0 && wave.name === 'Ambush'
    )
  );
});

// --- RUN FLOW ---
void test('a first Curio turns into a fight about 10% of the time and Sloth still appears where it did', () => {
  const visits = keys.map((key) => ({
    key,
    now: runReducer(camp(key), visit(0)),
    before: runReducer(
      camp(key, GLACIER_MATCH_GIRL_CONQUEST_VERSION),
      visit(0)
    ),
  }));
  const fights = visits.filter(({ now }) => isAmbush(now)).length;
  assert.ok(
    fights > keys.length * 0.04 && fights < keys.length * 0.18,
    'fights: ' + fights
  );
  for (const { now, before } of visits)
    assert.equal(isSloth(now), isSloth(before));
  assert.equal(visits.filter(({ before }) => isAmbush(before)).length, 0);
});

void test('misses build both chances on the run, and they reset in a new region', () => {
  for (const key of keys.slice(0, 60)) {
    const run = runReducer(camp(key), visit(0));
    if (isGuardedRoom(run)) continue;
    const expected = isAmbush(run)
      ? { fightMisses: 0, shopMisses: 1 }
      : isSloth(run)
        ? { fightMisses: 1, shopMisses: 0 }
        : { fightMisses: 1, shopMisses: 1 };
    assert.deepEqual(run.curioOdds, { region: 0, ...expected });
    if (isAmbush(run) || isSloth(run))
      assert.equal(run.eventRarityMisses, undefined);
    else
      assert.ok(
        run.eventRarityMisses,
        'a drawn event counts toward rarity misses'
      );
  }
  const primed = keys.map((key) =>
    runReducer(
      { ...camp(key), curioOdds: { region: 0, fightMisses: 9, shopMisses: 0 } },
      visit(0)
    )
  );
  assert.ok(
    primed.every((run) => isAmbush(run) || isSloth(run) || isGuardedRoom(run))
  );
  const stale = keys.map((key) =>
    runReducer(
      { ...camp(key), curioOdds: { region: 1, fightMisses: 9, shopMisses: 9 } },
      visit(0)
    )
  );
  const fresh = keys.map((key) => runReducer(camp(key), visit(0)));
  assert.deepEqual(
    stale.map((run) => run.phase.kind),
    fresh.map((run) => run.phase.kind)
  );
});

void test('winning the ambush returns to the map with the Curio spent', () => {
  const key = keys.find((candidate) =>
    isAmbush(runReducer(camp(candidate), visit(0)))
  )!;
  const started = runReducer(camp(key), visit(0));
  assert.equal(started.phase.kind, 'combat');
  const uid = started.phase.combat.heroes[0]!.uid;
  const ready: RunState = {
    ...started,
    phase: {
      ...started.phase,
      combat: {
        ...started.phase.combat,
        heroes: [
          {
            ...createHeroUnit('squire', uid, 1),
            hp: 1,
            guard: 0,
            row: 'front',
            col: 1,
          },
        ],
        hand: ['backhand'],
        energy: 5,
      },
    },
  };
  const won = runReducer(ready, {
    type: 'playCard',
    handIndex: 0,
    targetUid: uid,
  });
  assert.equal(won.phase.kind, 'area-camp');
  assert.equal(won.phase.event?.title, 'Ambush survived');
  assert.deepEqual(won.phase.visited, [0]);
  assert.equal(won.area?.battles.length, 1);
  assert.equal(won.area?.curioAmbush, undefined);
  assert.equal(runReducer(won, visit(0)), won);
});
