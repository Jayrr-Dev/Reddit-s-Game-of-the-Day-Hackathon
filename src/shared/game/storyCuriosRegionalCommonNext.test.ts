import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEXT_REGIONAL_CURIOS_CONQUEST_VERSION, REGIONAL_SLATE_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { drawCurioEvent, EVENT_LIBRARY, recordCurioEvent } from './eventLibrary.ts';
import { createRun, runReducer, sinCurioGold, type RunState } from './run.ts';
import { storyCurioChoices, storyCurioChoiceDetail, storyCurioFor } from './storyCurios.ts';
import { REGIONAL_COMMON_NEXT_CURIOS } from './storyCuriosRegionalCommonNext.ts';

const version = NEXT_REGIONAL_CURIOS_CONQUEST_VERSION;
const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };

void test('regional Common entries retain the approved regions, option wording, and rewards', () => {
  assert.deepEqual(REGIONAL_COMMON_NEXT_CURIOS.map(row => [
    row.id, row.title, row.region, row.rarity, row.since,
    row.choices.map(choice => [choice.label, choice.effect.kind, choice.effect.amount]),
  ]), [
    ['curio-the-lock-tenders-supper', 'The Lock Tenders\u2019 Supper', 'Gilded Lowlands', 'Common', version, [
      ['Warm the Broth', 'heal', 11], ['Turn Out the Apron', 'gold', 13],
    ]],
    ['curio-the-mittens-are-fighting', 'The Mittens Are Fighting', 'Glacier March', 'Common', version, [
      ['Separate the Mittens', 'heal', 8],
    ]],
    ['curio-the-eels-trial', 'The Eel\u2019s Trial', 'Veiled Wilds', 'Common', version, [
      ['Return the Stolen Spoon', 'gold', 13],
    ]],
  ]);
});

void test('regional Common registration gates draws by version, region and run history', () => {
  for (const event of REGIONAL_COMMON_NEXT_CURIOS) {
    assert.equal(storyCurioFor(event.id), event);
    const entry = EVENT_LIBRARY.find(row => row.id === event.id);
    assert.equal(entry?.curio?.once, true);
    assert.equal(entry?.curio?.region, event.region);
    assert.equal(entry?.curio?.since, version);
    const seen = EVENT_LIBRARY.filter(row => row.id !== event.id).map(row => row.id);
    const context = { site, regionName: event.region, version, weightedRarity: true } as const;
    assert.equal(drawCurioEvent(context, seen, 9, true)?.id, event.id);
    assert.equal(drawCurioEvent({ ...context, version: REGIONAL_SLATE_CONQUEST_VERSION }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent({ ...context, regionName: 'World Summit' }, seen, 9, true), undefined);
    const resolved = recordCurioEvent(seen, event.id);
    assert.equal(recordCurioEvent(resolved, event.id), resolved);
    assert.equal(drawCurioEvent(context, resolved, 9, true), undefined);
  }

  const unrelatedContext = { site, regionName: 'World Summit', weightedRarity: true } as const;
  // Hold out all version-50 entries except the three under test, so this checks
  // their effect on a different region without constraining sibling release rows.
  const unrelatedSeen = EVENT_LIBRARY.filter(row =>
    row.curio?.since === version && !REGIONAL_COMMON_NEXT_CURIOS.some(event => event.id === row.id),
  ).map(row => row.id);
  for (let seed = 1; seed <= 50; seed++) {
    assert.equal(
      drawCurioEvent({ ...unrelatedContext, version }, unrelatedSeen, seed, true)?.id,
      drawCurioEvent({ ...unrelatedContext, version: REGIONAL_SLATE_CONQUEST_VERSION }, unrelatedSeen, seed, true)?.id,
    );
  }
});

void test('regional Common Story choices apply their exact reward once and leave has no cost', () => {
  for (const event of REGIONAL_COMMON_NEXT_CURIOS) {
    assert.deepEqual(storyCurioChoices(event, REGIONAL_SLATE_CONQUEST_VERSION), []);
    assert.deepEqual(storyCurioChoices(event, version), event.choices);
    const base = createRun('regional-common:' + event.id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const state: RunState = { ...base, hp: 1, storyCurioGold: 100, phase: { kind: 'area-camp', explored: 1, storyCurio: { id: event.id } } };
    const left = runReducer(state, { type: 'storyCurioChoice', choice: 'leave' });
    assert.equal(left.hp, 1);
    assert.equal(sinCurioGold(left), 100);
    for (const index of [0, 1, 2] as const) {
      const action = { type: 'storyCurioChoice', choice: index } as const;
      const choice = storyCurioChoices(event, version)[index];
      const next = runReducer(state, action);
      if (!choice) {
        assert.equal(next, state);
        continue;
      }
      assert.equal(storyCurioChoiceDetail(choice), '');
      assert.ok(choice.outcome.trim());
      assert.notEqual(choice.outcome, event.description);
      assert.equal(next.hp, 1 + (choice.effect.kind === 'heal' ? Math.ceil(state.maxHp * choice.effect.amount / 100) : 0));
      assert.equal(sinCurioGold(next), 100 + (choice.effect.kind === 'gold' ? choice.effect.amount : 0));
      assert.equal(runReducer(next, action), next);
    }
  }
});
