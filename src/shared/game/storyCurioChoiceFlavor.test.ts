import './run.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { storyCurioChainPreviewStages } from './storyCurioChains.ts';
import { storyCurioOptionFlavor } from './storyCurioChoiceFlavor.ts';
import { STORY_CURIOS, storyCurioChoiceDetail, storyCurioChoices, storyCurioFor } from './storyCurios.ts';

void test('Every authored and current playable Curio choice has pre-choice subtext, without relying on its price', () => {
  const all = [...STORY_CURIOS, ...STORY_CURIOS.flatMap(event => storyCurioChainPreviewStages(event.id))];
  assert.ok(all.length >= 400);
  for (const event of all) {
    for (const choice of [...event.choices, ...storyCurioChoices(event, LATEST_CONQUEST_VERSION)]) {
      assert.ok(storyCurioOptionFlavor(event.id, choice), event.title + ' > ' + choice.label);
    }
  }
});

void test('The Ledger shows action-specific flavor without revealing the hidden chest outcome', () => {
  const event = storyCurioFor('plan-gilded-lowlands-the-ledger-under-the-weir');
  assert.ok(event);
  const chest = event.choices.find(choice => choice.label === 'Open the Toll Chest');
  assert.ok(chest);
  const detail = storyCurioChoiceDetail(chest, event.id, false);
  assert.match(detail, /iron clasp/);
  assert.doesNotMatch(detail, /gold|curse|72|mark on your palm/i);
});

void test('Paid choices do not lose their flavor or display the Gold price twice', () => {
  const event = storyCurioFor('plan-gilded-lowlands-the-unpaid-crossing');
  assert.ok(event);
  const paid = event.choices.find(choice => choice.label === 'Return the Ledger');
  assert.ok(paid);
  const live = storyCurioChoiceDetail(paid, event.id, false);
  assert.match(live, /Pella/);
  assert.doesNotMatch(live, /35/);
  assert.match(storyCurioChoiceDetail(paid, event.id), /35 Gold/);
});
