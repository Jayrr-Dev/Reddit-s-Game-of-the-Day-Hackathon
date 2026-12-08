import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeScore, replayRun, type RunAction } from './run.ts';
import {
  normalizeTraitNodeIds,
  traitNodeArms,
  traitNodeIds,
} from './character.ts';
import { replayForScore, replayForScoreAndUnlocks } from './replayForScore.ts';
import { RANKED_DAILY_DRAFT_ROUNDS, rankedDailyRun } from './rankedDaily.ts';
import { starterDeck } from './starters.ts';
import { playBotRun } from './testBot.ts';
import {
  restartLoggedRun,
  restoreLoggedRun,
  saveLoggedRun,
  type LoggedRun,
} from './runSave.ts';

const store = () => {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    key: (i: number) => [...data.keys()][i] ?? null,
  };
};
void test('old Vigor logs move hybrid purchases onto the two real paths without losing points', () => {
  const { left, right } = traitNodeArms('vigor');
  const trait = 'vigor' as const;
  const node = (id: number): RunAction => ({ type: 'setTraitNode', trait, node: id, owned: true });
  const actions = [node(1), node(left[21]!), node(right[21]!), { type: 'saveTraits' } as const];
  for (const profile of [undefined, { id: 'vigor-migration', wins: 0 }]) {
    const storage = store();
    storage.setItem('villain-arc:run:vigor-migration', JSON.stringify({
      attempt: 0, initialRings: { bossWins: 0, rareSlots: [] }, traitRuleVersion: 5, actions, profile,
    }));
    const migrated = restoreLoggedRun('vigor-migration', storage);
    const selected = [1, left[0]!, right[0]!].sort((a, b) => a - b);
    assert.equal(migrated.run.character.traits.vigor, 3);
    assert.deepEqual(traitNodeIds(migrated.run.character.traits, migrated.run.character.traitNodes, trait), selected);
    assert.deepEqual(migrated.run.character.savedTraitNodes?.vigor, selected);
    saveLoggedRun(migrated, storage);
    assert.deepEqual(restoreLoggedRun('vigor-migration', storage), migrated);
  }
});

const earn = (
  state: LoggedRun,
  bossWins: number,
  rareSlots: number[]
): LoggedRun => ({
  ...state,
  actions: [{ type: 'abandon' }],
  run: {
    ...state.run,
    character: {
      ...state.run.character,
      ringProgress: { bossWins, rareSlots },
    },
  },
});

void test('earned ring slots survive attempts and days, including slot ten, without duplicating wins', () => {
  const storage = store();
  const first = earn(restoreLoggedRun('day1', storage), 2, [10]);
  saveLoggedRun(first, storage);
  saveLoggedRun(first, storage);
  const second = restartLoggedRun(first, storage);
  assert.equal(second.attempt, 1);
  assert.deepEqual(second.initialRings, { bossWins: 2, rareSlots: [10] });
  const played = earn(second, 3, [6, 10]);
  saveLoggedRun(played, storage);
  saveLoggedRun(first, storage);
  const nextDay = restoreLoggedRun('day2', storage);
  assert.equal(nextDay.attempt, 0);
  assert.deepEqual(nextDay.initialRings, { bossWins: 3, rareSlots: [6, 10] });
  const reloaded = restoreLoggedRun('day1', storage);
  assert.equal(reloaded.attempt, 1);
  assert.deepEqual(
    reloaded.run,
    replayRun('day1', played.actions, second.initialRings, 1)
  );
});

void test('legacy action-only saves still replay, and an untouched start keeps attempt zero', () => {
  const storage = store();
  storage.setItem(
    'villain-arc:run:old',
    JSON.stringify([{ type: 'allocateTrait', trait: 'strength' }])
  );
  const restored = restoreLoggedRun('old', storage);
  assert.equal(restored.run.character.traits.strength, 1);
  assert.equal(restored.attempt, 0);
  const fresh = restoreLoggedRun('new', storage);
  assert.equal(restartLoggedRun(fresh, storage).attempt, 0);
});

void test('unlocked gear preserves the score from the public action log', () => {
  const day = '2030-09-01';
  const { actions } = playBotRun(day);
  const log: RunAction[] = [
    { type: 'equipItem', slot: 'ring', ringIndex: 1, itemId: 'iron-ring' },
    ...actions,
  ];
  const local = replayRun(day, log, { bossWins: 2, rareSlots: [10] }, 3);
  const ranked = replayForScore(day, log);
  assert.deepEqual(local.stats, ranked.stats);
  assert.equal(computeScore(local.stats), computeScore(ranked.stats));
  assert.equal(local.character.equipment.rings[1], 'iron-ring');
});
void test('saved logs restore a mix of old rank edits and new individual node selections', () => {
  const storage = store();
  const actions: RunAction[] = [
    { type: 'setTraitRank', trait: 'vigor', rank: 1 },
    { type: 'setTraitPathRank', trait: 'strength', path: 'right', rank: 1 },
    { type: 'setTraitNode', trait: 'dexterity', node: 63, owned: true },
    { type: 'chooseStop', option: 0 },
  ];
  storage.setItem('villain-arc:run:rank-migration', JSON.stringify(actions));
  const restored = restoreLoggedRun('rank-migration', storage);
  assert.deepEqual(restored.actions.slice(0, 2), actions.slice(0, 2));
  assert.deepEqual(
    traitNodeIds(
      restored.run.character.traits,
      restored.run.character.traitNodes,
      'dexterity'
    ),
    [1]
  );
  assert.deepEqual(restored.run, replayRun('rank-migration', restored.actions, undefined, 0, 0, [], undefined, undefined, undefined, true));
  saveLoggedRun(restored, storage);
  assert.deepEqual(
    restoreLoggedRun('rank-migration', storage).run,
    restored.run
  );
});

void test('legacy disconnected buys and an interior refund migrate once, while new logs strictly reject skips', () => {
  const storage = store();
  const { left, right } = traitNodeArms('strength');
  const [a, b, c] = [left[9]!, left[15]!, right[15]!];
  const node = (id: number, owned: boolean): RunAction => ({
    type: 'setTraitNode',
    trait: 'strength',
    node: id,
    owned,
  });
  const oldLog = [node(a, true), node(c, true), node(b, true), node(a, false)];
  const key = 'villain-arc:run:legacy-arms';
  storage.setItem(
    key,
    JSON.stringify({
      attempt: 0,
      initialRings: { bossWins: 0, rareSlots: [] },
      actions: oldLog,
    })
  );
  const migrated = restoreLoggedRun('legacy-arms', storage);
  const ids = traitNodeIds(
    migrated.run.character.traits,
    migrated.run.character.traitNodes,
    'strength'
  );
  assert.deepEqual(ids, normalizeTraitNodeIds('strength', [b, c]));
  assert.deepEqual(migrated.run, replayRun('legacy-arms', migrated.actions, undefined, 0, 0, [], undefined, undefined, undefined, true, undefined, undefined, true));
  saveLoggedRun(migrated, storage);
  assert.deepEqual(restoreLoggedRun('legacy-arms', storage), migrated);
  const saved = JSON.parse(storage.getItem(key)!);
  storage.setItem(key, JSON.stringify({ ...saved, actions: [node(c, true)] }));
  assert.equal(
    restoreLoggedRun('legacy-arms', storage).run.character.traits.strength,
    0
  );
});



void test('saved runs and server replays use the point budget from when the run began', () => {
  const storage = store();
  const day = 'progression-version';
  const key = 'villain-arc:run:' + day;
  const actions: RunAction[] = [{ type: 'setTraitRank', trait: 'strength', rank: 3 }];
  const base = { attempt: 0, initialRings: { bossWins: 0, rareSlots: [] }, traitRuleVersion: 5, actions };
  const profile = { id: 'old-or-new', wins: 0 };
  storage.setItem(key, JSON.stringify({ ...base, profile }));
  const legacy = restoreLoggedRun(day, storage);
  assert.equal(legacy.run.character.traits.strength, 3);
  assert.equal(replayForScoreAndUnlocks(day, actions, 0, [], undefined, undefined, undefined, true).state.character.traits.strength, 3);
  storage.setItem(key, JSON.stringify({ ...base, profile: { ...profile, progressionVersion: 2 } }));
  const current = restoreLoggedRun(day, storage);
  assert.equal(current.run.character.traits.strength, 0);
  assert.equal(replayForScoreAndUnlocks(day, actions).state.character.traits.strength, 0);
  saveLoggedRun(current, storage);
  assert.deepEqual(restoreLoggedRun(day, storage), current);
});

const dailyFixture = (day: string, id: string): LoggedRun => {
  const { initialRings } = restoreLoggedRun(day);
  const deck = Array.from({ length: RANKED_DAILY_DRAFT_ROUNDS }, () => starterDeck('Warrior')[0]!);
  const profile = { id, wins: 0, rankedDaily: { deck, region: 1, city: true as const } };
  return { profile, initialRings, attempt: 0, run: rankedDailyRun(day, profile), actions: [{ type: 'abandon' }] };
};

void test('Daily and Story keep separate logs and attempts across reload, replay, and either save order', () => {
  const day = 'independent-slots';
  const storage = store();
  const story = earn({ ...restoreLoggedRun(day, storage), profile: { id: 'story-id', wins: 0 } }, 2, [10]);
  saveLoggedRun(story, storage);
  const storyKey = 'villain-arc:run:' + day;
  const originalStory = storage.getItem(storyKey);
  const daily = dailyFixture(day, 'daily-id');
  saveLoggedRun(daily, storage, 'rankedDaily');
  const restoredDaily = restoreLoggedRun(day, storage, false, 'rankedDaily');
  assert.equal(restoredDaily.profile?.id, 'daily-id');
  assert.deepEqual(restoredDaily.actions, daily.actions);
  assert.equal(restoredDaily.run.phase.kind, 'fallen');
  assert.equal(storage.getItem(storyKey), originalStory);
  assert.deepEqual(restoreLoggedRun(day, storage).actions, story.actions);
  const dailyReplay = restartLoggedRun(restoredDaily, storage, false, 'rankedDaily');
  assert.equal(dailyReplay.attempt, 1);
  assert.deepEqual(dailyReplay.initialRings, { bossWins: 0, rareSlots: [] });
  saveLoggedRun(dailyReplay, storage, 'rankedDaily');
  assert.equal(restoreLoggedRun(day, storage, false, 'rankedDaily').attempt, 1);
  assert.equal(restoreLoggedRun(day, storage).attempt, 0);
  assert.equal(storage.getItem(storyKey), originalStory);
  saveLoggedRun(earn(dailyReplay, 5, [6]), storage, 'rankedDaily');
  assert.deepEqual(restoreLoggedRun('next-day', storage).initialRings, { bossWins: 2, rareSlots: [10] });
});

void test('an old shared-slot Daily save survives the first Story write', () => {
  const day = 'legacy-shared';
  const storage = store();
  const oldDaily = dailyFixture(day, 'legacy-daily');
  storage.setItem('villain-arc:run:' + day, JSON.stringify({
    profile: oldDaily.profile, attempt: 4, actions: oldDaily.actions, initialRings: oldDaily.initialRings,
  }));
  const freshStory = restoreLoggedRun(day, storage);
  assert.equal(freshStory.attempt, 0);
  assert.deepEqual(freshStory.actions, []);
  assert.equal(restoreLoggedRun(day, storage, false, 'rankedDaily').profile?.id, 'legacy-daily');
  saveLoggedRun(freshStory, storage);
  const migrated = restoreLoggedRun(day, storage, false, 'rankedDaily');
  assert.equal(migrated.profile?.id, 'legacy-daily');
  assert.equal(migrated.attempt, 4);
  assert.deepEqual(migrated.actions, oldDaily.actions);
  assert.equal(restoreLoggedRun(day, storage).profile, undefined);
});
