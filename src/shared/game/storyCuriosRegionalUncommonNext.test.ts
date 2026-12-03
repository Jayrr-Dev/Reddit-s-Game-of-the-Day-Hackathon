import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEXT_REGIONAL_CURIOS_CONQUEST_VERSION, REGIONAL_SLATE_CONQUEST_VERSION } from './conquestAreas.ts';
import { drawCurioEvent, EVENT_LIBRARY } from './eventLibrary.ts';
import { createRun, runReducer, sinCurioGold, type RunState } from './run.ts';
import { storyCurioChoices, storyCurioFor } from './storyCurios.ts';
import { REGIONAL_UNCOMMON_NEXT_CURIOS } from './storyCuriosRegionalUncommonNext.ts';

const version = NEXT_REGIONAL_CURIOS_CONQUEST_VERSION;
const expected = [
  ['uncommon-threefold-reach-the-third-witness', 'Threefold Reach', 'Swear on the Honest Chair', 10, 'Let the Lying Chair Testify', 27],
  ['uncommon-threefold-reach-a-bench-for-the-unnamed', 'Threefold Reach', 'Sit in the Middle', 13, 'Check Under the Bench', 19],
  ['uncommon-astral-highlands-wool-on-the-north-wind', 'Astral Highlands', 'Wind the Wool About Your Hands', 13, 'Search the Fold', 18],
] as const;

void test('regional uncommon releases keep their approved IDs, locality and exact v50 reward branches', () => {
  assert.equal(version, 50);
  assert.equal(REGIONAL_UNCOMMON_NEXT_CURIOS.length, expected.length);
  REGIONAL_UNCOMMON_NEXT_CURIOS.forEach((event, index) => {
    const fixture = expected[index];
    assert.ok(fixture);
    const [id, region, healLabel, heal, goldLabel, gold] = fixture;
    assert.equal(event.id, id);
    assert.equal(event.region, region);
    assert.equal(event.rarity, 'Uncommon');
    assert.equal(event.since, version);
    assert.deepEqual(storyCurioChoices(event, REGIONAL_SLATE_CONQUEST_VERSION), []);
    assert.deepEqual(storyCurioChoices(event, version).map(({ label, effect, cost, detail, curseFamily }) =>
      [label, effect, cost, detail, curseFamily]), [
      [healLabel, { kind: 'heal', amount: heal }, undefined, '', undefined],
      [goldLabel, { kind: 'gold', amount: gold }, undefined, '', undefined],
    ]);
  });
});

void test('v50 regional uncommon events resolve heal, gold, and leave through the real run reducer', () => {
  for (const [id, region, , heal, , gold] of expected) {
    const event = storyCurioFor(id);
    assert.ok(event);
    const site = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' } as const;
    const seen = EVENT_LIBRARY.filter((row) => row.id !== id).map((row) => row.id);
    const context = { site, regionName: region, version } as const;
    assert.equal(drawCurioEvent(context, seen, 9, true)?.id, id);
    assert.equal(drawCurioEvent({ ...context, version: REGIONAL_SLATE_CONQUEST_VERSION }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent({ ...context, regionName: 'Dominion Escarpment' }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent(context, [...seen, id], 9, true), undefined);

    const base = createRun('regional-uncommon:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const state: RunState = {
      ...base, hp: 1, storyCurioGold: 100,
      phase: { kind: 'area-camp', explored: 1, storyCurio: { id } },
    };
    const healAction = { type: 'storyCurioChoice', choice: 0 } as const;
    const goldAction = { type: 'storyCurioChoice', choice: 1 } as const;
    const healed = runReducer(state, healAction);
    const paid = runReducer(state, goldAction);
    const left = runReducer(state, { type: 'storyCurioChoice', choice: 'leave' });
    assert.equal(healed.hp, 1 + Math.ceil(state.maxHp * heal / 100));
    assert.equal(sinCurioGold(healed), 100);
    assert.equal(paid.hp, 1);
    assert.equal(sinCurioGold(paid), 100 + gold);
    assert.equal(left.hp, 1);
    assert.equal(sinCurioGold(left), 100);
    assert.equal(runReducer(healed, healAction), healed);
    assert.equal(runReducer(paid, goldAction), paid);
    assert.equal(runReducer(left, goldAction), left);
  }
});
