import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURIO_LUCK_CONQUEST_VERSION as latest, CURIO_MAX_HP_COST_CONQUEST_VERSION as old, type AreaSite } from './conquestAreas.ts';
import { drawCurioEvent, EVENT_LIBRARY } from './eventLibrary.ts';
import { createRun, isRunAction, runReducer, sinCurioGold, storyCurioCupPosition, type RunState } from './run.ts';
import { CUPS_PRIZE, CUPS_STAKE, cupShuffleFrames, LOCKKEEPERS_COIN_ID, PALE_DEALERS_WHEEL_ID, THREE_CUPS_ID } from './storyCurioLuck.ts';
import { storyCurioChoices, storyCurioFor, storyCurioHpCost } from './storyCurios.ts';

const camp = (id: string, seed: string, version: typeof latest | typeof old = latest): RunState => ({
  ...createRun(seed, undefined, 0, 0, [], undefined, 1, undefined, false, version),
  storyCurioGold: 100,
  phase: { kind: 'area-camp', explored: 1, storyCurio: { id } },
});
const flip = (run: RunState, choice: 0 | 1 = 0) => runReducer(run, { type: 'storyCurioChoice', choice });
const receipt = (run: RunState) => run.phase.kind === 'area-camp' ? run.phase.storyCurio?.result : undefined;

void test('the new coin can roll once only on the new rules', () => {
  const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };
  const skipped = EVENT_LIBRARY.filter(event => event.id !== LOCKKEEPERS_COIN_ID).map(event => event.id);
  assert.equal(drawCurioEvent({ site, version: latest }, skipped, 3, true)?.id, LOCKKEEPERS_COIN_ID);
  assert.equal(drawCurioEvent({ site, version: old }, skipped, 3, true), undefined);
  assert.equal(drawCurioEvent({ site, version: latest }, [...skipped, LOCKKEEPERS_COIN_ID], 3, true), undefined);
  assert.equal(EVENT_LIBRARY.find(e => e.id === LOCKKEEPERS_COIN_ID)?.choices.length, 3);
});

void test('both calls see the same coin face and exactly one pays out', () => {
  const faces = new Set<number>();
  for (let i = 0; i < 16; i++) {
    const run = camp(LOCKKEEPERS_COIN_ID, 'coin-seed-' + i);
    const heads = flip(run, 0);
    const tails = flip(run, 1);
    const face = receipt(heads)?.wagerFace;
    assert.ok(face === 0 || face === 1);
    faces.add(face);
    assert.equal(receipt(tails)?.wagerFace, face);
    assert.equal(sinCurioGold(heads), face === 0 ? 115 : 85);
    assert.equal(sinCurioGold(tails), face === 1 ? 115 : 85);
    assert.equal(flip(heads), heads);
  }
  assert.equal(faces.size, 2);
  const run = camp(LOCKKEEPERS_COIN_ID, 'poor');
  const poor = { ...run, storyCurioGold: 14 };
  assert.equal(flip(poor), poor);
  const left = runReducer(run, { type: 'storyCurioChoice', choice: 'leave' });
  assert.equal(sinCurioGold(left), 100);
  assert.equal(receipt(left), undefined);
});

void test('the wheel result matches the pointer and the original payouts', () => {
  const wheel = storyCurioFor(PALE_DEALERS_WHEEL_ID)!;
  const choices = storyCurioChoices(wheel, latest);
  assert.ok(choices[0]?.effect.kind === 'curioRisk');
  assert.equal(choices[0].effect.visual, 'wheel');
  assert.deepEqual(choices[0].effect.outcomes.map(o => o.weight), [1, 1, 1]);
  assert.equal(storyCurioChoices(wheel, old)[0]?.label, 'Turn the wheel');
  const faces = new Set<number>();
  for (let i = 0; i < 28; i++) {
    const run = camp(PALE_DEALERS_WHEEL_ID, 'wheel-seed-' + i);
    const spun = flip(run);
    const shown = receipt(spun);
    assert.ok(shown?.wagerFace === 0 || shown?.wagerFace === 1 || shown?.wagerFace === 2);
    faces.add(shown.wagerFace);
    assert.equal(sinCurioGold(spun), shown.wagerFace === 0 ? 145 : 70);
    assert.equal(spun.hp, shown.wagerFace === 2 ? run.hp - storyCurioHpCost(run.maxHp, 8) : run.hp);
    assert.equal(!!shown.riskCardOffer, shown.wagerFace === 1);
    const previous = flip(camp(PALE_DEALERS_WHEEL_ID, 'wheel-seed-' + i, old));
    assert.equal(sinCurioGold(previous), sinCurioGold(spun));
    assert.equal(receipt(previous)?.wagerFace, undefined);
  }
  assert.equal(faces.size, 3);
});

void test('the cups wager is paid before the shuffle and its reveal agrees with the actual swaps', () => {
  const seen = new Set<number>();
  for (let i = 0; i < 20; i++) {
    const run = camp(THREE_CUPS_ID, 'cups-' + i);
    assert.equal(flip(run), run);
    assert.ok(isRunAction({ type: 'storyCurioChoice', choice: 'startCups' }));
    const shuffled = runReducer(run, { type: 'storyCurioChoice', choice: 'startCups' });
    assert.equal(sinCurioGold(shuffled), 100 - CUPS_STAKE);
    assert.equal(runReducer(shuffled, { type: 'storyCurioChoice', choice: 'startCups' }), shuffled);
    const face = storyCurioCupPosition(shuffled);
    assert.ok(face === 0 || face === 1 || face === 2);
    seen.add(face);
    assert.equal(cupShuffleFrames(face)[0]?.[1], 1);
    assert.equal(cupShuffleFrames(face).at(-1)?.[face], 1);
    for (const call of [0, 1, 2] as const) {
      const guessed = runReducer(shuffled, { type: 'storyCurioChoice', choice: call });
      assert.equal(receipt(guessed)?.wagerFace, face);
      assert.equal(sinCurioGold(guessed), 100 - CUPS_STAKE + (call === face ? CUPS_PRIZE : 0));
      assert.equal(flip(guessed), guessed);
    }
  }
  assert.equal(seen.size, 3);
});

void test('no other event can start a cups wager; an unpaid or legacy run cannot start', () => {
  const start = { type: 'storyCurioChoice', choice: 'startCups' } as const;
  const other = camp(LOCKKEEPERS_COIN_ID, 'wrong');
  assert.equal(runReducer(other, start), other);
  const oldRun = camp(THREE_CUPS_ID, 'old', old);
  assert.equal(runReducer(oldRun, start), oldRun);
  const poor = { ...camp(THREE_CUPS_ID, 'poor'), storyCurioGold: CUPS_STAKE - 1 };
  assert.equal(runReducer(poor, start), poor);
});
