import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardId } from './cards.ts';
import { CARD_COPY_CURIOS_CONQUEST_VERSION as version, type AreaSite } from './conquestAreas.ts';
import { drawCurioEvent, EVENT_LIBRARY } from './eventLibrary.ts';
import { createRun, isRunAction, runReducer, sinCurioGold, storyCurioChoiceBlockReason, storyCurioCopyTargets, type RunState } from './run.ts';
import { CARD_COPY_CURIOS } from './storyCurioCardCopies.ts';
import { storyCurioHpCost } from './storyCurios.ts';

const [press, mirror] = CARD_COPY_CURIOS;
const action = { type: 'storyCurioChoice', choice: 0, deckCopies: [{ card: 'quickJab', index: 0 }] } as const;

function atCurio(id: string, deck: CardId[] = ['quickJab', 'ruin']): RunState {
  const run = createRun('copy-curio-' + id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...run, deck, storyCurioGold: 100, phase: { kind: 'area-camp', explored: 1, storyCurio: { id } } };
}

void test('both card-copy events can roll once, only in their intended region on a new campaign', () => {
  assert.equal(CARD_COPY_CURIOS.length, 2);
  const site: AreaSite = { name: 'Ancient Ruins', map: 'Ancient Ruins', kind: 'field', flavour: '' };
  for (const entry of CARD_COPY_CURIOS) {
    const skipped = EVENT_LIBRARY.filter(event => event.id !== entry.id).map(event => event.id);
    assert.ok(entry.region);
    const context = { site, regionName: entry.region, version } as const;
    assert.equal(drawCurioEvent(context, skipped, 7, true)?.id, entry.id);
    assert.equal(drawCurioEvent({ ...context, version: 159 }, skipped, 7, true), undefined);
    assert.equal(drawCurioEvent({ ...context, regionName: 'World Summit' }, skipped, 7, true), undefined);
    assert.equal(drawCurioEvent(context, [...skipped, entry.id], 7, true), undefined);
    assert.equal(EVENT_LIBRARY.find(event => event.id === entry.id)?.choices.length, 2);
  }
});

void test('press adds one plain copy, keeps the original Imbue, charges once, and shows the acquired card', () => {
  const run: RunState = { ...atCurio(press!.id), deckImbues: { 0: [{ gift: { kind: 'keyword', keyword: 'hold' } }] } };
  assert.ok(isRunAction(action));
  const next = runReducer(run, action);
  assert.deepEqual(next.deck, ['quickJab', 'ruin', 'quickJab']);
  assert.equal(next.deckImbues, run.deckImbues);
  assert.equal(next.deckImbues?.[2], undefined);
  assert.equal(sinCurioGold(next), 55);
  assert.ok(next.phase.kind === 'area-camp' && next.phase.storyCurio?.result?.card === 'quickJab');
  assert.equal(runReducer(next, action), next);
});

void test('mirror charges HP, never kills, and leaving is free', () => {
  const run = atCurio(mirror!.id);
  const cost = storyCurioHpCost(run.maxHp, 12);
  const next = runReducer(run, action);
  assert.deepEqual(next.deck, ['quickJab', 'ruin', 'quickJab']);
  assert.equal(next.hp, run.hp - cost);
  const tooWeak = { ...run, hp: cost };
  assert.equal(runReducer(tooWeak, action), tooWeak);
  const leave = runReducer(run, { type: 'storyCurioChoice', choice: 'leave' });
  assert.equal(leave.hp, run.hp);
  assert.equal(leave.deck, run.deck);
});

void test('invalid selections and unaffordable trades do not spend anything', () => {
  const run = atCurio(press!.id);
  assert.equal(runReducer(run, { type: 'storyCurioChoice', choice: 0 }), run);
  assert.equal(runReducer(run, { ...action, deckCopies: [{ card: 'ruin', index: 0 }] }), run);
  assert.equal(runReducer(run, { ...action, deckCopies: [...action.deckCopies, ...action.deckCopies] }), run);
  const poor = { ...run, storyCurioGold: 44 };
  assert.equal(runReducer(poor, action), poor);
  const capped = atCurio(press!.id, ['quickJab', 'quickJab', 'healingPotion']);
  assert.deepEqual(storyCurioCopyTargets(capped), []);
  assert.equal(storyCurioChoiceBlockReason(capped, press!.choices[0]), 'No cards can be copied.');
  assert.equal(runReducer(capped, action), capped);
  const gifted = { ...run, giftedRunCopies: [0] };
  assert.equal(runReducer(gifted, action), gifted);
});
